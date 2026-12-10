import { test, expect } from '../fixtures/auth';

test.beforeEach(async ({ page, loginAsAdmin }) => {
    await loginAsAdmin(page);
});

test.describe('Gestion du Matériel et Stocks', () => {
    test('Le formulaire de modification ajuste également le stock', async ({ page }) => {
        await page.goto('/admin/materiel');

        const editButton = page.getByRole('button', { name: /modifier/i }).first();
        await editButton.waitFor({ state: 'visible' });
        await editButton.click();

        await expect(page.locator('#equipment-stock')).toBeVisible();
        await expect(page.getByRole('button', { name: /historique des ajustements/i })).toBeVisible();

        const stockField = page.locator('#equipment-stock');
        const currentStock = Number(await stockField.inputValue());
        await stockField.fill(String(currentStock + 1));

        await page.getByRole('button', { name: /enregistrer les modifications/i }).click();

        await expect(page.getByText(/a été modifié/i)).toBeVisible({ timeout: 10000 });
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: 5000 });
    });
});