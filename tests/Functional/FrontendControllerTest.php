<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Board\BoardClient;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\MockResponse;

final class FrontendControllerTest extends WebTestCase
{
    /**
     * @return iterable<string, array{string, string}>
     */
    public static function pages(): iterable
    {
        yield 'home' => ['/', 'SingoldStau – Bahnschranke oben oder unten?'];
        yield 'methodology' => ['/methodik', 'Methodik – SingoldStau'];
        yield 'imprint' => ['/impressum', 'Impressum – SingoldStau'];
        yield 'privacy' => ['/datenschutz', 'Datenschutz – SingoldStau'];
    }

    #[DataProvider('pages')]
    public function testRendersShell(string $path, string $title): void
    {
        $client = static::createClient();
        $crawler = $client->request('GET', $path);

        self::assertResponseIsSuccessful();
        static::assertSame($title, $crawler->filter('title')->text());
        static::assertSame($title, $crawler->filter('meta[property="og:title"]')->attr('content'));
        static::assertSame('http://localhost' . $path, $crawler->filter('link[rel="canonical"]')->attr('href'));
        static::assertSame('de', $crawler->filter('html')->attr('lang'));
        static::assertCount(1, $crawler->filter('#app'));
        // The shell loads the app: entry from tests/Fixtures/vite, without it the tags would silently be missing
        static::assertCount(1, $crawler->filter('script[type="module"][src="/build/assets/app.js"]'));
        static::assertCount(1, $crawler->filter('link[rel="stylesheet"][href="/build/assets/app.css"]'));
        static::assertCount(1, $crawler->filter('link[rel="icon"][href="/favicon.svg"]'));
        // Installable: manifest and icons in public/
        static::assertCount(1, $crawler->filter('link[rel="manifest"][href="/manifest.webmanifest"]'));
        static::assertCount(1, $crawler->filter('link[rel="apple-touch-icon"][href="/apple-touch-icon.png"]'));
        static::assertFileExists(__DIR__ . '/../../public/manifest.webmanifest');
        static::assertFileExists(__DIR__ . '/../../public/sw.js');
        // Inline script sets the theme before first paint
        static::assertStringContainsString('singoldstau-theme', (string) $client->getResponse()->getContent());
        static::assertStringContainsString('public', (string) $client->getResponse()->headers->get('Cache-Control'));
        static::assertSame(
            'http://localhost/og-image.png',
            $crawler->filter('meta[property="og:image"]')->attr('content'),
        );
        static::assertSame('summary_large_image', $crawler->filter('meta[name="twitter:card"]')->attr('content'));
        static::assertFileExists(__DIR__ . '/../../public/og-image.png');
    }

    public function testSitemapListsThePages(): void
    {
        $client = static::createClient();
        $client->request('GET', '/sitemap.xml');

        self::assertResponseIsSuccessful();
        static::assertResponseHeaderSame('Content-Type', 'application/xml; charset=UTF-8');
        $xml = (string) $client->getResponse()->getContent();
        static::assertSame(4, substr_count($xml, '<loc>'));
        static::assertStringContainsString('<loc>http://localhost/methodik</loc>', $xml);
    }

    public function testRobotsFileNamesTheSitemap(): void
    {
        $robots = (string) file_get_contents(__DIR__ . '/../../public/robots.txt');

        static::assertStringContainsString('Sitemap: https://singoldstau.de/sitemap.xml', $robots);
        static::assertStringContainsString('Disallow: /api/internal/', $robots);
    }

    public function testDoesNotLoadExternalResources(): void
    {
        $client = static::createClient();
        $client->request('GET', '/');

        $content = (string) $client->getResponse()->getContent();
        static::assertStringNotContainsString('fonts.googleapis', $content);
        static::assertStringNotContainsString('https://cdn', $content);
    }

    public function testMetaAnswersWithoutCaching(): void
    {
        $client = static::createClient();
        static::getContainer()->set(BoardClient::class, new BoardClient(new MockHttpClient(new MockResponse('', [
            'http_code' => 500,
        ])), 'https://board.invalid/'));
        $client->request('GET', '/api/meta');

        self::assertResponseIsSuccessful();
        static::assertStringContainsString('no-store', (string) $client->getResponse()->headers->get('Cache-Control'));
        $data = json_decode((string) $client->getResponse()->getContent(), true);
        static::assertSame('SingoldStau', $data['name']);
        static::assertNull($data['fetchedAt']);
    }
}
