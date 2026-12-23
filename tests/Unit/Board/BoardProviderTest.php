<?php

declare(strict_types=1);

namespace App\Tests\Unit\Board;

use App\Board\BoardClient;
use App\Board\BoardProvider;
use App\Crossing\Train;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Cache\Adapter\ArrayAdapter;
use Symfony\Component\Clock\MockClock;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\MockResponse;

final class BoardProviderTest extends TestCase
{
    private const string NOW = '2026-12-23 12:15:54';

    private static function real(): string
    {
        return (string) file_get_contents(__DIR__ . '/../../Fixtures/singoldtakt/board.json');
    }

    /**
     * @param list<MockResponse> $answers
     */
    private function provider(array $answers, MockClock $clock): BoardProvider
    {
        $client = new BoardClient(new MockHttpClient($answers), 'https://board.invalid/');

        return new BoardProvider($client, new ArrayAdapter(clock: $clock), $clock, 60);
    }

    public function testReadsTheRealBoard(): void
    {
        $board = $this->provider([new MockResponse(self::real())], new MockClock(self::NOW))->board();

        static::assertCount(12, $board->trains);
        static::assertSame(new MockClock(self::NOW)->now()->getTimestamp(), $board->fetchedAt);
        static::assertSame(['RE', '57419', 2], [
            $board->trains[0]->type,
            $board->trains[0]->number,
            $board->trains[0]->delayMinutes(),
        ]);
        static::assertNull($board->trains[5]->expected);
        static::assertSame(0, $board->trains[5]->delayMinutes());
    }

    public function testTheBoardIsAsOldAsTheDataOfSingoldtakt(): void
    {
        // Singoldtakt still answers, but its collector stopped two hours ago
        $board = $this->provider([new MockResponse(self::real())], new MockClock('2026-12-23 14:15:54'))->board();

        static::assertSame(new MockClock(self::NOW)->now()->getTimestamp(), $board->fetchedAt);
    }

    #[DataProvider('unusableTimes')]
    public function testWithoutAUsableTimeOfTheDataTheRequestCounts(string $generatedAt): void
    {
        $body = (string) json_encode(['generatedAt' => $generatedAt, 'departures' => []]);
        $board = $this->provider([new MockResponse($body)], new MockClock(self::NOW))->board();

        static::assertSame(new MockClock(self::NOW)->now()->getTimestamp(), $board->fetchedAt);
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function unusableTimes(): iterable
    {
        yield 'missing' => [''];
        yield 'no time' => ['neulich'];
        yield 'clock of Singoldtakt is ahead' => ['2026-12-23T12:20:00+00:00'];
    }

    public function testAsksAtMostOncePerMinuteAndKeepsTheLastBoardWhileSingoldtaktIsDown(): void
    {
        $clock = new MockClock(self::NOW);
        $down = new MockResponse('', ['http_code' => 503]);
        $provider = $this->provider([new MockResponse(self::real()), $down], $clock);
        $first = $provider->board();
        $clock->sleep(50);
        static::assertEquals($first, $provider->board());

        $clock->sleep(20);
        $kept = $provider->board();
        static::assertSame($first->fetchedAt, $kept->fetchedAt);
        static::assertCount(12, $kept->trains);
        // Still down: the failure counts as an attempt, a third request would find no answer here
        $clock->sleep(30);
        static::assertCount(12, $provider->board()->trains);
    }

    public function testKeepsATrainThatJustLeftTheBoard(): void
    {
        // 13:52 to Memmingen, gone from the board a few seconds after its departure
        $clock = new MockClock('2026-12-23 12:51:30');
        $answers = [
            new MockResponse(self::real()),
            new MockResponse('{"departures": []}'),
            new MockResponse('{"departures": []}'),
        ];
        $provider = $this->provider($answers, $clock);
        $provider->board();

        $clock->sleep(65);
        $numbers = array_map(static fn(Train $train): string => $train->number, $provider->board()->trains);
        // 13:48 left four and a half minutes ago, the 14:17 vanished long before its departure
        static::assertSame(['62751', '57530', '57510'], $numbers);
        $clock->sleep(400);
        static::assertSame([], $provider->board()->trains);
    }

    #[DataProvider('unusableAnswers')]
    public function testUnusableAnswersLeaveTheBoardEmpty(string $body): void
    {
        $board = $this->provider([new MockResponse($body)], new MockClock(self::NOW))->board();

        static::assertNull($board->fetchedAt);
        static::assertSame([], $board->trains);
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function unusableAnswers(): iterable
    {
        yield 'no JSON' => ['<html>'];
        yield 'other JSON' => ['{"error": "x"}'];
    }

    public function testSkipsRowsWithoutTimeOrDirection(): void
    {
        $body = (string) json_encode([
            'departures' => [
                'x',
                ['planned' => 'gestern irgendwann', 'direction' => 'sued'],
                ['direction' => 'sued'],
                ['planned' => '2026-12-23T12:52:00+00:00', 'direction' => 'mond'],
                ['planned' => '2026-12-23T12:52:00+00:00', 'direction' => 'sued'],
            ],
        ]);
        $trains = $this->provider([new MockResponse($body)], new MockClock(self::NOW))->board()->trains;

        static::assertCount(1, $trains);
        static::assertSame(['Zug', '?', '?'], [$trains[0]->type, $trains[0]->number, $trains[0]->destination]);
    }
}
