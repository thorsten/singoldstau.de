<?php

declare(strict_types=1);

namespace App\Controller;

use App\Frontend\FontPreloads;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\RouterInterface;

/**
 * Renders the Twig shell for the React app. Routing inside the page is done by React.
 * Also lists the pages for search engines (/sitemap.xml).
 */
final class FrontendController extends AbstractController
{
    private const array PAGES = [
        'home' => [
            'title' => 'SingoldStau – Bahnschranke oben oder unten?',
            'description' => 'Ist die Schranke am Bahnhof Schwabmünchen oben oder unten? Prognose für die nächsten 60 Minuten.',
        ],
        'methodology' => [
            'title' => 'Methodik – SingoldStau',
            'description' => 'Wie SingoldStau aus den Abfahrten am Bahnhof berechnet, wann die Schranke schließt, und was die Prognose nicht weiß.',
        ],
        'imprint' => [
            'title' => 'Impressum – SingoldStau',
            'description' => 'Impressum von SingoldStau.',
        ],
        'privacy' => [
            'title' => 'Datenschutz – SingoldStau',
            'description' => 'Datenschutzerklärung von SingoldStau: keine Cookies, kein Tracking.',
        ],
    ];

    public function __construct(
        private readonly FontPreloads $fonts,
    ) {}

    #[Route('/', name: 'home', methods: ['GET'])]
    #[Route('/methodik', name: 'methodology', methods: ['GET'])]
    #[Route('/impressum', name: 'imprint', methods: ['GET'])]
    #[Route('/datenschutz', name: 'privacy', methods: ['GET'])]
    public function page(Request $request): Response
    {
        $name = (string) $request->attributes->get('_route');
        $page = self::PAGES[$name] ?? self::PAGES['home'];

        $response = $this->render('app.html.twig', [
            'title' => $page['title'],
            'description' => $page['description'],
            'canonical' => $request->getSchemeAndHttpHost() . $request->getPathInfo(),
            'fonts' => $this->fonts->hrefs(),
        ]);
        $response->setPublic();
        $response->setMaxAge(300);

        return $response;
    }

    #[Route('/sitemap.xml', name: 'sitemap', methods: ['GET'])]
    public function sitemap(Request $request, RouterInterface $router): Response
    {
        $paths = [];
        foreach ($router->getRouteCollection() as $route) {
            if ($route->getDefault('_controller') !== self::class . '::page') {
                continue;
            }
            $paths[] = $route->getPath();
        }

        $response = $this->render('sitemap.xml.twig', [
            'base' => $request->getSchemeAndHttpHost(),
            'paths' => $paths,
        ]);
        $response->headers->set('Content-Type', 'application/xml; charset=UTF-8');
        $response->setPublic();
        $response->setMaxAge(86_400);

        return $response;
    }
}
