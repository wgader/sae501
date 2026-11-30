import { expect, test } from '@playwright/test';

const member = {
    id: 12, email: 'asso@example.test', nom: 'Martin', prenom: 'Lou', roles: ['ROLE_ASSOCIATION'], typeCompte: 'association',
    nomAssociation: 'Club de Feytiat', logoUrl: null, modules: { subventions: true, materiel: true, salles: true, evenements: true },
};

const requests = {
    items: [{
        id: 'mat-21',
        rawId: 21,
        type: 'materiel',
        typeLabel: 'Matériel',
        intitule: 'Prêt pour le tournoi des jeunes',
        statut: 'En attente',
        statusCategory: 'active',
        createdAt: '2026-11-20T10:00:00+01:00',
        year: 2026,
        keyDates: { depot: '2026-11-20T10:00:00+01:00' },
    }],
    totalItems: 1,
    page: 1,
    limit: 8,
    totalPages: 1,
    counts: { all: 1, active: 1, closed: 0, subvention: 0, materiel: 1, salle: 0, evenement: 0 },
};

test('Toute la carte d’une démarche ouvre son détail', async ({ page }) => {
    await page.addInitScript((session) => {
        localStorage.setItem('session', JSON.stringify({ kind: 'association', user: session }));
    }, member);
    await page.route(/\/api\//, async (route) => {
        const { pathname } = new URL(route.request().url());
        if (pathname === '/api/auth/session') return route.fulfill({ json: { user: member } });
        if (pathname === '/api/association/requests') return route.fulfill({ json: requests });
        if (pathname === '/api/schedules/history') return route.fulfill({ json: { association: { id: 1, nom: 'Club' }, totals: { roomReservationCount: 0, roomHoursGranted: 0, equipmentReservationCount: 0, equipmentQuantity: 0 }, years: [] } });
        return route.fulfill({ json: [] });
    });

    await page.goto('/historique');
    const link = page.getByRole('link', { name: 'Prêt pour le tournoi des jeunes' });
    await expect(link).toHaveAttribute('href', '/historique/demande?id=mat-21&type=materiel');

    // Un clic n’importe où sur la carte, ici près du bord droit (loin du titre), ouvre le détail.
    const card = page.getByRole('article').filter({ hasText: 'Prêt pour le tournoi des jeunes' });
    const box = await card.boundingBox();
    if (!box) throw new Error('Carte introuvable');
    await card.click({ position: { x: box.width - 140, y: box.height - 12 } });
    await expect(page).toHaveURL(/\/historique\/demande\?id=mat-21&type=materiel/);
});
