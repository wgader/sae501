import { expect, test, type Page } from '@playwright/test';

const member = {
    id: 12, email: 'asso@example.test', nom: 'Martin', prenom: 'Lou', roles: ['ROLE_ASSOCIATION'], typeCompte: 'association',
    nomAssociation: 'Club de Feytiat', logoUrl: null, modules: { subventions: true, materiel: true, salles: true, evenements: true },
};

const profile = {
    id: 12, email: 'asso@example.test', telephone: null, nom: 'Martin', prenom: 'Lou', nomAssociation: 'Club de Feytiat',
    nombreMembres: null, categorie: null, logoUrl: null, typeCompte: 'association',
    moduleSubventionActif: true, moduleMaterielActif: true, moduleSalleActif: true, moduleEvenementActif: true,
};

const admin = {
    id: 1, email: 'admin@example.test', nom: 'Durand', prenom: 'Camille', roles: ['ROLE_MAIRIE', 'ROLE_ADMIN'],
    typeCompte: 'mairie', nomAssociation: null, logoUrl: null, modules: null,
};

const association = {
    id: 7, nom: 'Foot Club Nord', statut: 'VALIDATED', permissions: ['salles'], createdAt: '2024-01-10T10:00:00+01:00',
    nombreMembres: 30, categorie: null, logoUrl: null, documents: [],
    contact: { nom: 'Martin', prenom: 'Lou', email: 'lou@example.test', telephone: null },
};

async function signIn(page: Page, kind: 'association' | 'admin', user: object) {
    await page.addInitScript(({ kind, user }) => {
        localStorage.setItem('session', JSON.stringify({ kind, user }));
    }, { kind, user });
}

test('L’association modifie son nom, ses adhérents et sa catégorie depuis son profil', async ({ page }) => {
    await signIn(page, 'association', member);
    let sent: Record<string, unknown> | null = null;
    await page.route(/\/api\//, async (route) => {
        const request = route.request();
        const { pathname } = new URL(request.url());
        if (pathname === '/api/auth/session') return route.fulfill({ json: { user: member } });
        if (pathname === '/api/account/profile' && request.method() === 'PATCH') {
            sent = request.postDataJSON();
            return route.fulfill({ json: { ...profile, ...sent, nomAssociation: 'Feytiat Basket', nombreMembres: 42, categorie: 'Sport' } });
        }
        if (pathname === '/api/account/profile') return route.fulfill({ json: profile });
        return route.fulfill({ json: [] });
    });

    await page.goto('/profil');
    const identity = page.getByRole('group', { name: 'Mon association' });
    await identity.getByLabel('Nom de l’association').fill('Feytiat Basket');
    await identity.getByLabel('Nombre d’adhérents').fill('42');
    await identity.getByLabel('Catégorie d’activité').selectOption('Sport');
    await page.getByRole('button', { name: /Enregistrer les modifications/ }).click();

    await expect(page.getByRole('status').filter({ hasText: 'Vos informations ont bien été mises à jour.' })).toBeVisible();
    expect(sent).toMatchObject({ nomAssociation: 'Feytiat Basket', nombreMembres: 42, categorie: 'Sport', prenom: 'Lou', nom: 'Martin' });
});

test('Le profil affiche l’erreur du serveur sous le champ concerné', async ({ page }) => {
    await signIn(page, 'association', member);
    await page.route(/\/api\//, async (route) => {
        const request = route.request();
        const { pathname } = new URL(request.url());
        if (pathname === '/api/auth/session') return route.fulfill({ json: { user: member } });
        if (pathname === '/api/account/profile' && request.method() === 'PATCH') {
            return route.fulfill({ status: 422, json: { message: 'Données invalides.', errors: { nomAssociation: 'Le nom de l’association est obligatoire.' } } });
        }
        if (pathname === '/api/account/profile') return route.fulfill({ json: profile });
        return route.fulfill({ json: [] });
    });

    await page.goto('/profil');
    await page.getByLabel('Nom de l’association').fill('');
    await page.getByRole('button', { name: /Enregistrer les modifications/ }).click();

    await expect(page.getByText('Le nom de l’association est obligatoire.')).toBeVisible();
});

test('Le nombre d’adhérents n’accepte que des chiffres et reste plafonné', async ({ page }) => {
    await signIn(page, 'association', member);
    let patched = false;
    await page.route(/\/api\//, async (route) => {
        const request = route.request();
        const { pathname } = new URL(request.url());
        if (pathname === '/api/auth/session') return route.fulfill({ json: { user: member } });
        if (pathname === '/api/account/profile' && request.method() === 'PATCH') {
            patched = true;
            return route.fulfill({ json: profile });
        }
        if (pathname === '/api/account/profile') return route.fulfill({ json: profile });
        return route.fulfill({ json: [] });
    });

    await page.goto('/profil');
    const members = page.getByLabel('Nombre d’adhérents');
    await members.pressSequentially('1e2-5');
    await expect(members).toHaveValue('125');

    await members.fill('');
    await members.pressSequentially('1000000000000');
    await expect(members).toHaveValue('100000');
    await members.fill('');
    await members.pressSequentially('999999');
    await expect(members).toHaveValue('999999');
    await expect(page.getByText('Le nombre d’adhérents ne peut pas dépasser 100 000.')).toBeVisible();

    // Rien ne part au serveur tant que l’erreur est affichée.
    await page.getByRole('button', { name: /Enregistrer les modifications/ }).click();
    expect(patched).toBe(false);
});

test('La mairie modifie l’identité et le contact d’une association', async ({ page }) => {
    await signIn(page, 'admin', admin);
    let sent: Record<string, unknown> | null = null;
    await page.route(/\/api\//, async (route) => {
        const request = route.request();
        const { pathname } = new URL(request.url());
        if (pathname === '/api/auth/session') return route.fulfill({ json: { user: admin } });
        if (pathname === '/api/admin/associations/7' && request.method() === 'PATCH') {
            sent = request.postDataJSON();
            return route.fulfill({ json: { ...association, ...sent } });
        }
        if (pathname === '/api/admin/associations/7') return route.fulfill({ json: association });
        return route.fulfill({ json: { items: [], totalItems: 0 } });
    });

    await page.goto('/admin/association/fiche?id=7');
    await page.getByRole('button', { name: 'Modifier' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Modifier l’association' });
    await dialog.getByLabel('Nom de l’association').fill('Chorale du Bourg');
    await dialog.getByLabel('Catégorie d’activité').selectOption('Culture & patrimoine');
    await dialog.getByLabel('Prénom').fill('Alex');
    await dialog.getByRole('button', { name: 'Enregistrer' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText('Les informations de l’association ont été mises à jour.')).toBeVisible();
    await expect(page.getByText('Culture & patrimoine')).toBeVisible();
    expect(sent).toMatchObject({
        nom: 'Chorale du Bourg',
        nombreMembres: 30,
        categorie: 'Culture & patrimoine',
        contact: { prenom: 'Alex', nom: 'Martin', email: 'lou@example.test', telephone: null },
    });
});
