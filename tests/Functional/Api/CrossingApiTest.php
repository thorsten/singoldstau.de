<?php

declare(strict_types=1);

namespace App\Tests\Functional\Api;

use App\Board\BoardClient;
use App\Crossing\Direction;
use App\Crossing\Edge;
use App\Crossing\Measurement;
use App\Crossing\OffsetLearner;
use App\Crossing\Offsets;
use App\Crossing\Train;
use App\Entity\Report;
use App\Repository\ReportRepository;
use DateTimeImmutable;
use PHPUnit\Framework\Attributes\DataProvider;
use Psr\Cache\CacheItemPoolInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\MockResponse;

final class CrossingApiTest extends WebTestCase
{
    use ClockSensitiveTrait;

    /**
     * 13:29 to Augsburg is expected at 13:31, so the barrier closes at 13:26:30.
     *
     * @param int $boardAge seconds since Singoldtakt collected the data; the fixture gets this time as generatedAt
     */
    private function browser(string $utc = '2026-12-23 12:15:54', int $boardAge = 0): KernelBrowser
    {
        $now = new DateTimeImmutable($utc);
        self::mockTime($now);
        $client = static::createClient();
        // One kernel for the whole test, the replaced client lives in it
        $client->disableReboot();
        $replaced = 0;
        $board = str_replace(
            '"generatedAt": "2026-12-23T12:15:54+00:00"',
            sprintf('"generatedAt": "%s"', $now->modify(sprintf('-%d seconds', $boardAge))->format(DATE_ATOM)),
            (string) file_get_contents(__DIR__ . '/../../Fixtures/singoldtakt/board.json'),
            $replaced,
        );
        static::assertSame(1, $replaced);
        $answer = static fn(): MockResponse => new MockResponse($board);
        static::getContainer()->set(
            BoardClient::class,
            new BoardClient(new MockHttpClient($answer), 'https://board.invalid/'),
        );

        $throttle = static::getContainer()->get('cache.throttle');
        static::assertInstanceOf(CacheItemPoolInterface::class, $throttle);
        $throttle->clear();

        return $client;
    }

    /**
     * @return array<array-key, mixed>
     */
    private function json(KernelBrowser $client): array
    {
        $data = json_decode((string) $client->getResponse()->getContent(), true);
        static::assertIsArray($data);

        return $data;
    }

    private function report(KernelBrowser $client, string $body, string $ip = '192.0.2.1'): int
    {
        $client->request(
            'POST',
            '/api/reports',
            server: ['CONTENT_TYPE' => 'application/json', 'REMOTE_ADDR' => $ip],
            content: $body,
        );

        return $client->getResponse()->getStatusCode();
    }

    private function reports(): ReportRepository
    {
        $service = static::getContainer()->get(ReportRepository::class);
        static::assertInstanceOf(ReportRepository::class, $service);

        return $service;
    }

    private function learner(): OffsetLearner
    {
        $service = static::getContainer()->get(OffsetLearner::class);
        static::assertInstanceOf(OffsetLearner::class, $service);

        return $service;
    }

    public function testForecastFromTheRealBoard(): void
    {
        $client = $this->browser();
        $client->request('GET', '/api/forecast');

        self::assertResponseIsSuccessful();
        static::assertStringContainsString('no-store', (string) $client->getResponse()->headers->get('Cache-Control'));
        $data = $this->json($client);
        $clock = static fn(int $at): string => gmdate('H:i:s', $at);
        static::assertSame(['12:26:30', '12:30:00'], [
            $clock($data['closures'][0]['from']),
            $clock($data['closures'][0]['to']),
        ]);
        static::assertSame(
            [
                'type' => 'RE',
                'number' => '57419',
                'destination' => 'Augsburg Hbf',
                'direction' => 'augsburg',
                'live' => true,
                'delayMin' => 2,
            ],
            array_slice($data['closures'][0]['trains'][0], 0, 6),
        );
        // The coupled parts at 13:52 are one closing
        static::assertCount(2, $data['closures'][2]['trains']);
        static::assertSame($data['now'], $data['fetchedAt']);
        static::assertSame([0, []], [$data['measured'], $data['reports']]);
        static::assertSame(['reports' => 0, 'medianError' => null], $data['accuracy']);
        static::assertSame([], $data['unknown']);
    }

    public function testAReportIsStoredWithItsTrainAndShownToOthers(): void
    {
        $client = $this->browser('2026-12-23 12:26:00');
        static::assertSame(201, $this->report($client, '{"edge": "close"}'));
        static::assertTrue($this->json($client)['matched']);

        $report = $this->reports()->findAll()[0];
        static::assertSame([Edge::Close, Direction::Augsburg, -300, -270, 'RE', '57419', true, '2026-12-23 12:29'], [
            $report->edge,
            $report->direction,
            $report->offsetSeconds,
            $report->predictedSeconds,
            $report->trainType,
            $report->trainNumber,
            $report->live,
            $report->trainPlanned?->format('Y-m-d H:i'),
        ]);

        $client->request('GET', '/api/forecast');
        $data = $this->json($client);
        static::assertSame([['edge' => 'close', 'at' => $data['now']]], $data['reports']);
        static::assertSame(1, $data['measured']);
        // (5 × −270 − 300) / 6 = −275: the next forecast already moves a little
        static::assertSame('12:26:25', gmdate('H:i:s', $data['closures'][0]['from']));
    }

    public function testAReportWithoutKnownTrainIsKeptButTeachesNothing(): void
    {
        $client = $this->browser('2026-12-23 13:02:00');
        static::assertSame(201, $this->report($client, '{"edge": "close"}'));
        static::assertFalse($this->json($client)['matched']);

        static::assertNull($this->reports()->findAll()[0]->offsetSeconds);
        static::assertFalse($this->reports()->findAll()[0]->stale);
        static::assertEquals(new Offsets(), $this->learner()->offsets());
    }

    public function testReportsWithoutTrainOnThreeDaysBecomeAHint(): void
    {
        $client = $this->browser('2026-12-23 12:15:54');
        foreach (['2026-12-20 13:02', '2026-12-21 13:05', '2026-12-22 13:09', '2026-12-22 13:12'] as $utc) {
            $this->reports()->add(new Report(new DateTimeImmutable($utc), Edge::Close));
        }
        // Found no train only because the train data was old: says nothing about the board
        foreach (['2026-12-20 13:32', '2026-12-21 13:35', '2026-12-22 13:39'] as $utc) {
            $this->reports()->add(new Report(new DateTimeImmutable($utc), Edge::Close, stale: true));
        }

        $client->request('GET', '/api/forecast');
        $unknown = $this->json($client)['unknown'];
        static::assertSame(
            [['13:00:00', '13:15:00', 3, 28]],
            array_map(static fn(array $closing): array => [
                gmdate('H:i:s', $closing['from']),
                gmdate('H:i:s', $closing['to']),
                $closing['days'],
                $closing['of'],
            ], $unknown),
        );
    }

    public function testAReportWhileTheTrainDataIsOldIsKeptButTeachesNothing(): void
    {
        // Same report as above, but the delays are eleven minutes old: the train may be somewhere else by now
        $client = $this->browser('2026-12-23 12:26:00', 660);
        static::assertSame(201, $this->report($client, '{"edge": "close"}'));
        static::assertFalse($this->json($client)['matched']);

        static::assertNull($this->reports()->findAll()[0]->offsetSeconds);
        static::assertTrue($this->reports()->findAll()[0]->stale);
        static::assertEquals(new Offsets(), $this->learner()->offsets());
    }

    public function testSlowsDownRepeatedReportsOfOneConnection(): void
    {
        $client = $this->browser();
        static::assertSame(201, $this->report($client, '{"edge": "open"}'));
        static::assertSame(429, $this->report($client, '{"edge": "open"}'));
        static::assertSame(201, $this->report($client, '{"edge": "open"}', '192.0.2.2'));
        static::assertSame(2, $this->reports()->count());
    }

    #[DataProvider('invalidBodies')]
    public function testRejectsInvalidReports(string $body): void
    {
        $client = $this->browser();
        static::assertSame(422, $this->report($client, $body));
        static::assertSame(0, $this->reports()->count());
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function invalidBodies(): iterable
    {
        yield 'unknown edge' => ['{"edge": "kaputt"}'];
        yield 'wrong type' => ['{"edge": 1}'];
        yield 'no object' => ['"close"'];
        yield 'no JSON' => ['close'];
    }

    public function testRejectsForms(): void
    {
        $client = $this->browser();
        $client->request('POST', '/api/reports', ['edge' => 'close']);
        self::assertResponseStatusCodeSame(415);
    }

    private function learnFrom(int $count, Edge $edge, int $offset, ?int $delay = 0, int $predicted = -270): void
    {
        $planned = 1_798_027_200;
        $train = new Train(
            'RE',
            '1',
            'Augsburg Hbf',
            Direction::Augsburg,
            $planned,
            null === $delay ? null : $planned + $delay,
        );
        for ($i = 0; $i < $count; $i++) {
            $this->reports()->add(
                new Report(
                    new DateTimeImmutable('2026-12-23 12:00'),
                    $edge,
                    new Measurement($train, $offset, $predicted),
                ),
            );
        }
    }

    public function testManyReportsDecideAndSenselessOnesDoNot(): void
    {
        static::bootKernel();
        $this->learnFrom(45, Edge::Close, -330);
        // (5 × −270 + 45 × −330) / 50
        static::assertEquals(new Offsets(augsburgClose: -324), $this->learner()->offsets());

        // Opening before closing: back to the estimate for this direction
        $this->learnFrom(60, Edge::Open, -600);
        static::assertEquals(new Offsets(), $this->learner()->offsets());
    }

    public function testReportsForTrainsWithoutLiveTimeTeachNothing(): void
    {
        static::bootKernel();
        $this->learnFrom(20, Edge::Close, -100, null);
        static::assertEquals(new Offsets(), $this->learner()->offsets());
    }

    public function testSaysHowFarTheForecastWasFromTheReports(): void
    {
        $client = $this->browser();
        // Too few to say anything
        $this->learnFrom(4, Edge::Close, -300);
        $client->request('GET', '/api/forecast');
        static::assertSame(['reports' => 4, 'medianError' => null], $this->json($client)['accuracy']);

        // 30 seconds early four times, 50 late three times, no live time once: the middle of 30 30 30 30 50 50 50
        $this->learnFrom(3, Edge::Open, -10, predicted: -60);
        $this->learnFrom(1, Edge::Close, -900, null);
        $client->request('GET', '/api/forecast');
        static::assertSame(['reports' => 7, 'medianError' => 30], $this->json($client)['accuracy']);
    }
}
