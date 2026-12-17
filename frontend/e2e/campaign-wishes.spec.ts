import { expect, test, type Page } from '@playwright/test';

const association = {
    id: 12, email: 'asso@example.test', nom: 'Martin', prenom: 'Lou', roles: ['ROLE_ASSOCIATION'], typeCompte: 'association',
    nomAssociation: 'Club de Feytiat', logoUrl: null, modules: { subventions: true, materiel: true, salles: true, evenements: true },
};
const admin = { id: 1, email: 'admin@example.test', nom: 'Admin', prenom: 'Mairie', roles: ['ROLE_ADMIN'], typeCompte: 'mairie', nomAssociation: null, logoUrl: null, modules: null };

const campaign = {
    id: 7, seasonLabel: 'Saison 2027-2028', openingAt: '2026-11-01T08:00:00+01:00', closingAt: '2026-12-15T18:00:00+01:00',
    periodStart: '2027-09-01', periodEnd: '2028-06-30', resourceTypes: ['salle'], status: 'ACTIVE', createdAt: '2026-10-01T08:00:00+01:00', updatedAt: '2026-10-01T08:00:00+01:00',
};
// Règles de réservation utilisées pour borner les dates de campagne.
const RULES = { lastDay: '2099-12-31', maxDays: 3, stepMinutes: 10, minMinutes: 30, openingTime: '08:00', closingTime: '23:00', blockedPeriods: [] };

const gym = { id: 3, nom: 'Gymnase municipal', capaciteMax: 80, adresse: 'Feytiat', description: '', imageUrl: null, isActive: true, accesPmr: true, equipementsInclus: [], horairesOuverture: { debut: '08:00', fin: '23:00' } };

const wish = (id: number, club: string, period: 'morning' | 'afternoon' | 'evening' | 'full_day' = 'morning', status = 'En attente d’arbitrage par la mairie') => ({
    id, type: 'RECURRENT', status, salle: { id: 3, nom: 'Gymnase municipal' }, dayOfWeek: 2, dayLabel: 'Mardi', periode: period,
    periodeLabel: { morning: 'Matin', afternoon: 'Après-midi', evening: 'Soirée', full_day: 'Toute la journée' }[period],
    frequency: 'weekly', frequencyLabel: 'Hebdomadaire', activity: `Entraînement ${club}`, audience: 'youth', audienceLabel: 'Jeunes (moins de 18 ans)',
    expectedAttendance: 24, decisionComment: null, association: { id: id, nom: club }, submittedAt: '2026-11-20T10:00:00+01:00',
});

async function signIn(page: Page, user: object, kind: 'association' | 'admin') {
    await page.addInitScript(([session, sessionKind]) => {
        localStorage.setItem('session', JSON.stringify({ kind: sessionKind, user: session }));
    }, [user, kind] as const);
}

/** Le premier vœu se règle pour le 7 septembre 2027, sauf si une autre date est fournie. */
async function fillFirstWish(page: Page, activity: string, attendance?: string, date = '2027-09-07') {
    const wishCard = page.getByRole('group', { name: 'Vœu 1' });
    await wishCard.getByLabel('Date souhaitée').fill(date);
    await wishCard.getByRole('group', { name: 'Période souhaitée' }).getByRole('button', { name: 'Matin' }).click();
    if (attendance !== undefined) {
        await wishCard.getByLabel('Effectif prévu (facultatif)').fill(attendance);
    }
    await wishCard.getByLabel('Activité').fill(activity);
    const roomSelect = wishCard.getByLabel('Salle souhaitée');
    await expect(roomSelect.locator('option')).toHaveCount(2);
    await roomSelect.selectOption('3');
    return wishCard;
}

test.describe('Vœux de campagne', () => {
    test('L’association saisit, vérifie puis transmet ses vœux', async ({ page }) => {
        await signIn(page, association, 'association');
        let posted: unknown = null;
        await page.route(/\/api\//, async (route) => {
            const { pathname } = new URL(route.request().url());
            if (pathname === '/api/auth/session') return route.fulfill({ json: { user: association } });
            if (pathname === '/api/rooms') return route.fulfill({ json: [gym] });
            if (pathname === '/api/rooms/booking-rules') return route.fulfill({ json: RULES });
            if (pathname === '/api/campaigns/current/requests') return route.fulfill({ json: { campaign, requests: [] } });
            if (pathname === '/api/campaigns/current/wishes' && route.request().method() === 'POST') {
                posted = route.request().postDataJSON();
                return route.fulfill({ status: 201, json: { id: 1, submittedAt: '2026-11-23T10:00:00+01:00', wishes: [wish(1, 'Club de Feytiat')] } });
            }
            if (pathname === '/api/campaigns/current/wishes') return route.fulfill({ json: { campaign, submissions: [] } });
            return route.fulfill({ json: [] });
        });

        await page.goto('/campagne');
        const wishCard = await fillFirstWish(page, 'Entraînement de basket U13');
        const fieldOrder = await wishCard.locator('h3, label, legend').evaluateAll((elements) =>
            elements.map((element) => element.textContent?.trim() ?? ''),
        );
        expect(fieldOrder.indexOf('Salle souhaitée')).toBeLessThan(fieldOrder.indexOf('Date et période'));
        expect(fieldOrder.indexOf('Date souhaitée')).toBeLessThan(fieldOrder.indexOf('Période souhaitée'));
        expect(fieldOrder.indexOf('Date et période')).toBeLessThan(fieldOrder.indexOf('Activité'));
        expect(fieldOrder.indexOf('Activité')).toBeLessThan(fieldOrder.indexOf('Effectif prévu (facultatif)'));
        const wishDetails = wishCard.getByRole('complementary', { name: 'Détails du vœu' });
        const periodGroup = wishCard.getByRole('group', { name: 'Période souhaitée' });
        await expect(wishCard.getByLabel('Date souhaitée')).toHaveAttribute('min', '2027-09-01');
        await expect(wishCard.getByLabel('Date souhaitée')).toHaveAttribute('max', '2028-06-30');
        await expect(periodGroup.getByRole('button')).toHaveCount(4);
        await expect(periodGroup.getByRole('button', { name: 'Matin' })).toHaveAttribute('aria-pressed', 'true');
        await expect(wishDetails.getByLabel('Activité')).toBeVisible();
        await expect(wishDetails.getByLabel('Effectif prévu (facultatif)')).toBeVisible();
        await expect(wishCard.getByText('Récurrence')).toHaveCount(0);
        await page.getByRole('button', { name: 'Vérifier mes vœux' }).click();

        await expect(page.getByRole('heading', { name: 'Vérifiez vos vœux' })).toBeVisible();
        await expect(page.getByRole('cell', { name: 'Gymnase municipal' })).toBeVisible();
        await expect(page.getByText('Effectif non précisé')).toBeVisible();
        await page.getByRole('button', { name: 'Transmettre mes 1 vœu' }).click();

        await expect(page.getByText('Vœux transmis à la mairie')).toBeVisible();
        expect(posted).toEqual({
            wishes: [{
                salleId: 3,
                startDate: '2027-09-07',
                dayOfWeek: 2,
                periode: 'morning',
                frequency: 'weekly',
                activity: 'Entraînement de basket U13',
                audience: 'all',
                expectedAttendance: null,
            }],
        });
    });

    test('Les règles ponctuelles ne bloquent pas les dates de campagne', async ({ page }) => {
        await signIn(page, association, 'association');
        const campaign2028 = {
            ...campaign,
            seasonLabel: 'Saison 2028',
            periodStart: '2028-01-01',
            periodEnd: '2028-12-31',
        };
        let bookingRulesRequests = 0;
        let submissions = 0;
        await page.route(/\/api\//, async (route) => {
            const { pathname } = new URL(route.request().url());
            if (pathname === '/api/auth/session') return route.fulfill({ json: { user: association } });
            if (pathname === '/api/rooms') return route.fulfill({ json: [gym] });
            if (pathname === '/api/rooms/booking-rules') {
                bookingRulesRequests += 1;
                return route.fulfill({ json: {
                    ...RULES,
                    lastDay: '2026-12-31',
                    blockedPeriods: [{ start: '2028-01-04', end: '2028-01-04', label: 'Saison 2028' }],
                } });
            }
            if (pathname === '/api/campaigns/current/requests') return route.fulfill({ json: { campaign: campaign2028, requests: [] } });
            if (pathname === '/api/campaigns/current/wishes' && route.request().method() === 'POST') {
                submissions += 1;
                return route.fulfill({
                    status: 422,
                    json: {
                        message: 'Vœu invalide.',
                        errors: [
                            { line: 1, field: 'dayOfWeek', message: 'Vœu 1 : le jour doit correspondre à la date de début.' },
                            { line: 1, field: 'periode', message: 'Vœu 1 : choisissez une période valide.' },
                        ],
                    },
                });
            }
            if (pathname === '/api/campaigns/current/wishes') return route.fulfill({ json: { campaign: campaign2028, submissions: [] } });
            return route.fulfill({ json: [] });
        });

        await page.goto('/campagne');
        expect(bookingRulesRequests).toBe(0);
        const wishCard = page.getByRole('group', { name: 'Vœu 1' });
        const reviewButton = page.getByRole('button', { name: 'Vérifier mes vœux' });
        await reviewButton.click();
        await expect(wishCard.getByLabel('Salle souhaitée')).toHaveAttribute('aria-invalid', 'true');
        await expect(wishCard.getByText('Choisissez la date de début.')).toBeVisible();
        await expect(wishCard.getByRole('group', { name: 'Période souhaitée' })).toHaveAttribute('aria-invalid', 'true');
        await expect(wishCard.getByLabel('Activité')).toHaveAttribute('aria-invalid', 'true');
        await expect(wishCard.getByLabel('Effectif prévu (facultatif)')).toHaveAttribute('aria-invalid', 'false');

        const dateInput = wishCard.getByLabel('Date souhaitée');
        await expect(dateInput).toHaveAttribute('min', '2028-01-01');
        await expect(dateInput).toHaveAttribute('max', '2028-12-31');
        await dateInput.fill('2028-01-04');
        await expect(dateInput).toHaveAttribute('aria-invalid', 'false');
        await expect(reviewButton).toBeDisabled();

        await fillFirstWish(page, 'Entraînement de basket U13', '81', '2028-01-04');
        await expect(wishCard.getByText('Capacité de la salle : 80 personnes.')).toBeVisible();
        await expect(reviewButton).toBeDisabled();
        expect(submissions).toBe(0);

        await wishCard.getByLabel('Effectif prévu (facultatif)').fill('24');
        await reviewButton.click();
        await page.getByRole('button', { name: 'Transmettre mes 1 vœu' }).click();
        await expect(wishCard.getByText('Le jour doit correspondre à la date de début.')).toBeVisible();
        await expect(wishCard.getByText('Choisissez une période valide.')).toBeVisible();
        expect(submissions).toBe(1);
    });

    test('Une campagne fermée pendant la saisie bloque l’envoi', async ({ page }) => {
        await signIn(page, association, 'association');
        await page.route(/\/api\//, async (route) => {
            const { pathname } = new URL(route.request().url());
            if (pathname === '/api/auth/session') return route.fulfill({ json: { user: association } });
            if (pathname === '/api/rooms') return route.fulfill({ json: [gym] });
            if (pathname === '/api/rooms/booking-rules') return route.fulfill({ json: RULES });
            if (pathname === '/api/campaigns/current/requests') return route.fulfill({ json: { campaign, requests: [] } });
            if (pathname === '/api/campaigns/current/wishes' && route.request().method() === 'POST') {
                return route.fulfill({ status: 403, json: { code: 'CAMPAIGN_CLOSED', message: 'La période de dépôt des vœux est terminée.' } });
            }
            if (pathname === '/api/campaigns/current/wishes') return route.fulfill({ json: { campaign, submissions: [] } });
            return route.fulfill({ json: [] });
        });

        await page.goto('/campagne');
        await fillFirstWish(page, 'Yoga', '10');
        await page.getByRole('button', { name: 'Vérifier mes vœux' }).click();
        await page.getByRole('button', { name: 'Transmettre mes 1 vœu' }).click();

        await expect(page.getByText('La campagne est clôturée')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Vérifier mes vœux' })).toHaveCount(0);
    });

    test('La mairie voit dix associations sur le même créneau dans un seul accordéon', async ({ page }) => {
        await signIn(page, admin, 'admin');
        const clubs = Array.from({ length: 10 }, (_, i) => wish(i + 1, `Club ${i + 1}`));
        let accepted: unknown = null;
        await page.route(/\/api\//, async (route) => {
            const { pathname } = new URL(route.request().url());
            if (pathname === '/api/auth/session') return route.fulfill({ json: { user: admin } });
            if (pathname === '/api/admin/campaigns') return route.fulfill({ json: [campaign] });
            if (pathname === `/api/admin/campaigns/${campaign.id}/requests`) return route.fulfill({ json: { campaign, requests: [] } });
            if (pathname === `/api/admin/campaign-wishes/campaigns/${campaign.id}`) {
                return route.fulfill({ json: {
                    groups: [
                        { key: '3-2-morning', salle: { id: 3, nom: 'Gymnase municipal', capaciteMax: 80 }, dayOfWeek: 2, dayLabel: 'Mardi', periodeLabel: 'Matin', disputed: true, wishes: clubs },
                        { key: '3-3-afternoon', salle: { id: 3, nom: 'Gymnase municipal', capaciteMax: 80 }, dayOfWeek: 3, dayLabel: 'Mercredi', periodeLabel: 'Après-midi', disputed: false, wishes: [{ ...wish(20, 'Club seul', 'afternoon'), dayOfWeek: 3, dayLabel: 'Mercredi' }] },
                    ],
                    counts: { total: 11, pending: 11, accepted: 0, refused: 0, disputed: 1 },
                } });
            }
            if (pathname === '/api/admin/campaign-wishes/4/accept') {
                accepted = route.request().postDataJSON();
                return route.fulfill({ json: { accepted: 4, refused: [1, 2, 3, 5, 6, 7, 8, 9, 10], reservations: 30, skipped: ['2027-10-06'] } });
            }
            return route.fulfill({ json: [] });
        });

        await page.goto('/admin/campagnes');
        const slot = page.getByRole('button', { name: /Gymnase municipal Mardi · Matin/ });
        await expect(slot).toContainText('10 vœux en concurrence');
        await expect(slot).toHaveAttribute('aria-expanded', 'false');

        await slot.click();
        await expect(slot).toHaveAttribute('aria-expanded', 'true');
        await expect(page.getByText('Entraînement Club 10')).toBeVisible();

        await page.getByRole('listitem').filter({ hasText: 'Entraînement Club 4' }).last().getByRole('button', { name: 'Attribuer' }).click();
        await expect(page.getByText('Refuser en même temps les')).toBeVisible();
        await page.getByRole('dialog').getByRole('button', { name: 'Attribuer' }).click();
        expect(accepted).toEqual({ refuseOthers: true });
        // Le vœu attribué devient des créneaux datés : le bilan l'indique, dates déjà prises comprises.
        await expect(page.getByRole('status').filter({ hasText: '30 dates ajoutées au planning' })).toContainText('6 octobre');
    });
});
