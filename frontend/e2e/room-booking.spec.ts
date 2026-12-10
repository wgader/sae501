import { expect, test, type Page } from '@playwright/test';

const room = (id: number, nom: string, capaciteMax: number, accesPmr: boolean) => ({
    id,
    nom,
    description: null,
    imageUrl: null,
    adresse: '1 rue de la Mairie',
    capaciteMax,
    accesPmr,
    equipementsInclus: id === 1 ? ['cuisine', 'videoprojecteur'] : [],
    horairesOuverture: { debut: '08:00', fin: '23:00' },
    isActive: true,
});

const ROOMS = [
    room(1, 'Salle libre accessible', 40, true),
    room(2, 'Salle déjà réservée', 80, true),
    room(3, 'Salle libre sans accès', 80, false),
    room(4, 'Petite salle libre', 10, true),
];

const CAMPAIGN = {
    id: 7,
    seasonLabel: 'Saison 2028',
    openingAt: '2027-01-01T00:00:00+01:00',
    closingAt: '2099-09-30T23:59:59+02:00',
    periodStart: '2098-01-01',
    periodEnd: '2098-12-31',
    resourceTypes: ['salle'],
    status: 'ACTIVE',
    createdAt: '2027-01-01T00:00:00+01:00',
    updatedAt: '2027-01-01T00:00:00+01:00',
};

const now = new Date();
const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
const monthKey = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, '0')}`;
const monthLabel = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(nextMonth);
const FULL_DAY = `${monthKey}-15`;

const RULES = {
    lastDay: '2099-12-31',
    maxDays: 3,
    stepMinutes: 10,
    minMinutes: 30,
    openingTime: '08:00',
    closingTime: '23:00',
    blockedPeriods: [],
};

const USER = {
    id: 1,
    email: 'membre@example.test',
    nom: 'Membre',
    prenom: 'Club',
    roles: ['ROLE_ASSOCIATION'],
    typeCompte: 'association',
    nomAssociation: 'Club de test',
    logoUrl: null,
    modules: { subventions: true, materiel: true, salles: true, evenements: true },
};

/** Simule l'API : la salle 2 est occupée, et chaque vérification de disponibilité est comptée. */
async function mockApi(page: Page, campaignOpen: boolean) {
    const availabilityCalls: string[] = [];

    await page.addInitScript((user) => {
        localStorage.setItem('session', JSON.stringify({ kind: 'association', user }));
    }, USER);

    await page.route(/\/api\//, async (route) => {
        const url = new URL(route.request().url());
        const json = (body: unknown) => route.fulfill({ json: body });

        if (url.pathname === '/api/auth/session') return json({ user: USER });
        if (url.pathname === '/api/rooms') return json(ROOMS);
        if (url.pathname === '/api/rooms/booking-rules') return json(RULES);
        if (url.pathname === '/api/campaigns/current') {
            return json({ active: campaignOpen, campaign: campaignOpen ? CAMPAIGN : null });
        }
        if (url.pathname === '/api/campaigns/current/requests') {
            return json({ campaign: campaignOpen ? CAMPAIGN : null, requests: [] });
        }

        const availability = url.pathname.match(/^\/api\/rooms\/(\d+)\/availability$/);
        if (availability) {
            availabilityCalls.push(url.search);
            const startDay = url.searchParams.get('start')?.slice(0, 10) ?? '';
            const endDay = url.searchParams.get('end')?.slice(0, 10) ?? '';
            const includesFullDay = startDay <= FULL_DAY && endDay >= FULL_DAY;
            const occupied = availability[1] === '2' && includesFullDay
                ? [{ id: 9, start: `${FULL_DAY}T00:00:00+00:00`, end: `${FULL_DAY}T23:59:59+00:00`, statut: 'Validée', isPreReserved: false, campaignId: null, periode: 'morning' }]
                : [];
            return json({ room: ROOMS[0], start: '', end: '', occupiedSlots: occupied });
        }

        return json([]);
    });

    return availabilityCalls;
}

test.describe('Choix d’une salle', () => {
    const dayButton = (page: Page, day: number) => page.getByRole('button', { name: new RegExp(` ${day} ${monthLabel}, `) });
    const searchForDay = async (page: Page, day: number, attendees?: number) => {
        await page.getByRole('button', { name: /Sélectionner un créneau/ }).click();
        await page.getByRole('button', { name: 'Mois suivant' }).click();
        await dayButton(page, day).first().click();
        await page.getByRole('button', { name: 'Après-midi', exact: true }).click();
        if (attendees !== undefined) {
            await page.getByLabel('Nombre de personnes').fill(String(attendees));
        }
        await page.getByRole('button', { name: 'Valider la recherche' }).click();
    };

    test('La recherche préalable, les capacités et les équipements filtrent les résultats', async ({ page }) => {
        await mockApi(page, false);
        await page.goto('/salles');
        await expect(page.getByText('Recherchez une salle disponible')).toBeVisible();
        await expect(page.locator('article', { hasText: 'Salle libre accessible' })).toHaveCount(0);

        await searchForDay(page, 10, 30);

        await expect(page.getByText('3 salles libres')).toBeVisible();
        await expect(page.getByText('Petite salle libre')).toHaveCount(0);

        await page.getByRole('button', { name: /Filtrer les salles/ }).click();
        await page.getByLabel('Moins de 50').check();
        await page.getByRole('button', { name: /Voir \d+ espaces?/ }).click();
        await expect(page.getByText('1 salle libre')).toBeVisible();
        await expect(page.getByText('Salle libre sans accès')).toHaveCount(0);

        await page.getByRole('button', { name: /Filtrer les salles/ }).click();
        await page.getByLabel('Toutes les capacités').check();
        await page.getByLabel('Accessible aux personnes handicapées').check();
        await page.getByLabel('Cuisine').check();
        await page.getByRole('button', { name: /Voir \d+ espaces?/ }).click();
        await expect(page.getByText('1 salle libre')).toBeVisible();
        await expect(page.getByText('Salle libre sans accès')).toHaveCount(0);
    });

    test('Pendant une campagne ouverte, seuls ses jours sont fermés au ponctuel', async ({ page }) => {
        await mockApi(page, true);
        // La période de la campagne commence le 20 du mois prochain.
        await page.route('**/api/rooms/booking-rules', (route) => route.fulfill({
            json: { ...RULES, blockedPeriods: [{ start: `${monthKey}-20`, end: '2098-12-31', label: 'Saison 2028' }] },
        }));
        await page.goto('/salles');

        await expect(page.getByText('Une campagne est ouverte')).toBeVisible();
        await expect(page.getByText('Recherchez une salle disponible')).toBeVisible();
        await page.getByRole('button', { name: /Sélectionner un créneau/ }).click();
        await page.getByRole('button', { name: 'Mois suivant' }).click();
        await expect(dayButton(page, 22).first()).toBeDisabled();
        await expect(dayButton(page, 10).first()).toBeEnabled();
    });

    test('Les périodes indisponibles sont bloquées et la durée reste limitée', async ({ page }) => {
        await mockApi(page, false);
        await page.goto('/salles');
        await searchForDay(page, 10);
        await page.locator('article', { hasText: 'Salle déjà réservée' }).getByRole('button', { name: /Réserver|Choisir cette salle/ }).click();
        await expect(page.getByRole('heading', { name: 'Choisissez votre créneau' })).toBeVisible();

        await dayButton(page, 15).click();
        await expect(page.getByRole('button', { name: 'Matin', exact: true })).toBeDisabled();
        await expect(page.getByRole('button', { name: 'Après-midi', exact: true })).toBeEnabled();

        await dayButton(page, 3).click();
        await dayButton(page, 5).click();
        await expect(page.getByText('3 jours', { exact: true })).toBeVisible();

        // Au-delà de trois jours, le clic commence une nouvelle sélection.
        await dayButton(page, 8).click();
        await dayButton(page, 12).click();
        await expect(page.getByRole('group', { name: /Période facultative · .* 12 / })).toBeVisible();
        await page.getByRole('button', { name: 'Soirée', exact: true }).click();
        await expect(page.getByText('Période sélectionnée : Soirée')).toBeVisible();
    });

    test('La recherche et la réservation de salle acceptent une période non précisée', async ({ page }) => {
        await mockApi(page, false);
        await page.goto('/salles');
        await page.getByRole('button', { name: /Sélectionner un créneau/ }).click();
        await page.getByRole('button', { name: 'Mois suivant' }).click();
        await dayButton(page, 15).first().click();
        await page.getByRole('button', { name: 'Valider la recherche' }).click();

        await page.locator('article', { hasText: 'Salle libre accessible' })
            .getByRole('button', { name: /Réserver|Choisir cette salle/ })
            .click();
        await page.getByLabel(/Motif de l’événement/).fill('Assemblée générale');
        const submit = page.getByRole('button', { name: 'Confirmer la demande' });
        await expect(submit).toBeEnabled();
        await submit.click();

        await expect(page.getByText(/sans préférence horaire/)).toBeVisible();
    });
});
