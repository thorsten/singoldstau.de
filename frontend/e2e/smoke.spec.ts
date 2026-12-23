import { expect, NOW, test } from './support';

test.describe('Startseite', () => {
  test('zeigt Zustand, Stunde und Schließungen', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle('SingoldStau – Bahnschranke oben oder unten?');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Oben');
    await expect(page.getByText('Voraussichtlich noch 11 Minuten, bis gegen 13:26.')).toBeVisible();
    await expect(page.getByRole('list', { name: 'Schließungen' }).getByRole('listitem')).toHaveCount(4);
    await expect(page.getByText('Das ist eine Prognose, kein Signal.')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toContainText('kein Angebot der Bahn, der BRB oder der Stadt');
  });

  test('ist zu, solange der Zug kommt', async ({ page }) => {
    await page.clock.setFixedTime(new Date(NOW.getTime() + 13 * 60_000));
    // Uhr des Servers mitstellen, sonst rechnet die Seite die Abweichung heraus
    await page.route('**/api/forecast', async (route) => {
      const response = await route.fetch();
      const forecast = await response.json();
      await route.fulfill({ json: { ...forecast, now: forecast.now + 780, fetchedAt: forecast.now + 780 } });
    });
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Unten');
    await expect(page.getByText('Der Zug ist 2 Minuten zu spät. Du jetzt auch.')).toBeVisible();
    await expect(page.locator('.scene')).toHaveAttribute('data-state', 'down');
  });

  test('sagt per Tastatur, ob man durchkommt', async ({ page }) => {
    await page.goto('/');
    const slider = page.getByRole('slider');
    await slider.focus();
    for (let i = 0; i < 7; i += 1) {
      await page.keyboard.press('ArrowRight');
    }
    await expect(page.getByText(/Gegen 13:27 ist sie voraussichtlich unten.*Taubentalstraße/)).toBeVisible();
    await page.reload();
    await expect(slider).toHaveValue('12');
  });

  test('nimmt eine Meldung an', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Geht gerade zu' }).click();

    await expect(page.getByText('Danke! Den Zug kannte ich noch gar nicht. Vermutlich Güter.')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Unten');
    await expect(page.getByRole('button', { name: 'Geht gerade auf' })).toBeDisabled();
  });

  test('schneidet die offene Schranke in keiner Breite ab', async ({ page }) => {
    for (const width of [320, 390, 900, 1600]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      await expect(page.locator('.scene')).toHaveAttribute('data-state', 'up');
      await expect(async () => {
        const [boom, ground] = await page.evaluate(() =>
          ['.boom.left', '.gate-ground .scene'].map((selector) => document.querySelector(selector)?.getBoundingClientRect().top ?? 0),
        );
        expect(boom).toBeGreaterThanOrEqual(ground ?? 0);
      }).toPass();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    }
  });

  test('führt über den Footer zu Methodik und Impressum', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Methodik' }).click();
    await expect(page).toHaveURL(/\/methodik$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Methodik');

    await page.getByRole('contentinfo').getByRole('link', { name: 'Impressum' }).click();
    await expect(page).toHaveTitle('Impressum – SingoldStau');
  });

  test('vergleicht auf der Methodik RE und BRB mit der Prognose', async ({ page }) => {
    await page.goto('/methodik');
    const table = page.getByRole('table');
    await expect(table.getByRole('row')).toHaveCount(3);
    await expect(table).toContainText('Nach Augsburg');
    await expect(table).toContainText('4:30 vor der Abfahrt');
    await expect(page.getByText('Bisher gibt es keine Meldung mit Live-Zeit, die einer Zugart zugeordnet ist.')).toBeVisible();
  });

  test('meldet eine unbekannte Adresse als nicht gefunden', async ({ page }) => {
    await page.goto('/gibt-es-nicht');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/nicht gefunden/i);
  });
});

test.describe('Farbschema', () => {
  test('folgt dem System, lässt sich umschalten und bleibt nach dem Neuladen', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/datenschutz');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.getByRole('button', { name: 'Dunklen Modus einschalten' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('button', { name: 'Hellen Modus einschalten' })).toBeVisible();

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});
