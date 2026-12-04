import { expect, test } from '@playwright/test';

// Réponses de l'API simulées : le test porte sur le widget, l'API a ses propres tests PHPUnit.
test.beforeEach(async ({ page }) => {
    await page.route(/\/api\//, (route) => route.fulfill({ status: 401, json: {} }));
});

test('Une suggestion rapide renvoie vers la connexion pour un visiteur', async ({ page }) => {
    await page.route('**/api/chatbot/message', (route) => {
        expect(route.request().postDataJSON()).toEqual({ suggestion: 'materiel' });
        return route.fulfill({
            json: {
                answer: 'Pour emprunter du matériel, choisissez les articles dans le catalogue.',
                actions: [{ id: 'connexion', label: 'Se connecter', path: '/connexion' }],
                resolved: true,
                degraded: false,
                contact: null,
            },
        });
    });
    await page.goto('/');

    await page.getByRole('button', { name: 'Ouvrir l’assistant Féo' }).click();
    const dialog = page.getByRole('dialog', { name: 'Féo, votre assistant' });
    await dialog.getByRole('button', { name: 'Emprunter du matériel' }).click();

    await expect(dialog.getByText('choisissez les articles dans le catalogue')).toBeVisible();
    await dialog.getByRole('link', { name: 'Se connecter' }).click();
    await expect(page).toHaveURL(/\/connexion$/);
    await expect(dialog).toBeHidden();
});

test('Une question hors sujet affiche le contact de la mairie', async ({ page }) => {
    await page.route('**/api/chatbot/message', (route) =>
        route.fulfill({
            json: {
                answer: 'Je ne suis pas en mesure de répondre précisément à cette question.',
                actions: [{ id: 'contact', label: 'Écrire à la mairie', path: '/contact' }],
                resolved: false,
                degraded: false,
                contact: { email: 'contact@ville-feytiat.fr', phone: '05 55 00 00 00', hours: 'Du lundi au vendredi' },
            },
        }),
    );
    await page.goto('/');

    await page.getByRole('button', { name: 'Ouvrir l’assistant Féo' }).click();
    const dialog = page.getByRole('dialog', { name: 'Féo, votre assistant' });
    await dialog.getByLabel('Votre question pour Féo').fill('Quelle est la recette de la tarte aux pommes ?');
    await dialog.getByLabel('Votre question pour Féo').press('Enter');

    await expect(dialog.getByRole('link', { name: 'contact@ville-feytiat.fr' })).toHaveAttribute('href', 'mailto:contact@ville-feytiat.fr');
    await expect(dialog.getByRole('link', { name: '05 55 00 00 00' })).toHaveAttribute('href', 'tel:0555000000');
    await expect(dialog.getByRole('link', { name: 'Écrire à la mairie' })).toBeVisible();
});

test('Une panne laisse réessayer, et un lien externe n’est jamais affiché', async ({ page }) => {
    let calls = 0;
    await page.route('**/api/chatbot/message', (route) => {
        calls += 1;
        if (calls === 1) return route.fulfill({ status: 503, json: { message: 'Service indisponible' } });
        return route.fulfill({
            json: {
                answer: 'Vos demandes sont dans l’historique.',
                actions: [{ id: 'piege', label: 'Lien piégé', path: 'https://exemple.invalid' }],
                resolved: true,
                degraded: true,
                contact: null,
            },
        });
    });
    await page.goto('/');

    await page.getByRole('button', { name: 'Ouvrir l’assistant Féo' }).click();
    const dialog = page.getByRole('dialog', { name: 'Féo, votre assistant' });
    await dialog.getByRole('button', { name: 'Suivre un dossier' }).click();
    await expect(dialog.getByText('Service indisponible')).toBeVisible();

    await dialog.getByRole('button', { name: 'Réessayer' }).click();
    await expect(dialog.getByText('Vos demandes sont dans l’historique.')).toBeVisible();
    await expect(dialog.getByText('Mode simplifié')).toBeVisible();
    await expect(dialog.getByRole('link', { name: 'Lien piégé' })).toHaveCount(0);
});

test('Échap ferme l’assistant et rend le focus au bouton', async ({ page }) => {
    await page.goto('/');
    const launcher = page.getByRole('button', { name: 'Ouvrir l’assistant Féo' });

    await launcher.click();
    await expect(page.getByLabel('Votre question pour Féo')).toBeFocused();
    await page.keyboard.press('Escape');

    await expect(page.getByRole('dialog', { name: 'Féo, votre assistant' })).toBeHidden();
    await expect(launcher).toBeFocused();
});

test('L’assistant n’apparaît pas dans l’espace mairie', async ({ page }) => {
    await page.goto('/admin');

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ouvrir l’assistant Féo' })).toHaveCount(0);
});
