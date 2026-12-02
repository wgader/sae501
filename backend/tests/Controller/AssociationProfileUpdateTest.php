<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Entity\Association;

/**
 * Identité de l’association (nom, adhérents, catégorie) : modifiable par l’association depuis
 * son profil et par la mairie depuis la fiche, avec les mêmes contrôles.
 */
final class AssociationProfileUpdateTest extends ControllerRouteTestCase
{
    public function testMemberUpdatesTheAssociationIdentityAndTheirName(): void
    {
        $member = $this->signInAssociationMember(['salles']);

        $this->requestJson('PATCH', '/api/account/profile', [
            'nomAssociation' => '  Feytiat Basket  ',
            'nombreMembres' => 42,
            'categorie' => 'Sport',
            'prenom' => 'Camille',
            'nom' => 'Durand',
        ]);

        $this->assertResponseIsSuccessful();
        $this->assertJsonContains([
            'nomAssociation' => 'Feytiat Basket',
            'nombreMembres' => 42,
            'categorie' => 'Sport',
            'prenom' => 'Camille',
            'nom' => 'Durand',
        ]);
        $this->em->clear();
        $association = $this->em->find(Association::class, $member->getAssociation()?->getId());
        self::assertSame('Feytiat Basket', $association?->getNom());
    }

    public function testMemberCanClearTheMembersAndCategory(): void
    {
        $this->signInAssociationMember(['salles']);

        $this->requestJson('PATCH', '/api/account/profile', ['nombreMembres' => 12, 'categorie' => 'Loisirs']);
        $this->requestJson('PATCH', '/api/account/profile', ['nombreMembres' => null, 'categorie' => '']);

        $this->assertResponseIsSuccessful();
        $this->assertJsonContains(['nombreMembres' => null, 'categorie' => null]);
    }

    public function testInvalidIdentityIsRefusedFieldByField(): void
    {
        $this->signInAssociationMember(['salles']);

        $this->requestJson('PATCH', '/api/account/profile', [
            'nomAssociation' => '   ',
            'nombreMembres' => -3,
            'categorie' => 'Pétanque intergalactique',
        ]);

        $this->assertResponseStatusCodeSame(422);
        $errors = $this->response()['errors'];
        self::assertArrayHasKey('nomAssociation', $errors);
        self::assertArrayHasKey('nombreMembres', $errors);
        self::assertArrayHasKey('categorie', $errors);
    }

    public function testAbsurdMembersCountsAreRefused(): void
    {
        $this->signInAssociationMember(['salles']);

        foreach ([1000000000000, '1e3', 2.5, 100001] as $members) {
            $this->requestJson('PATCH', '/api/account/profile', ['nombreMembres' => $members]);
            $this->assertResponseStatusCodeSame(422);
            self::assertArrayHasKey('nombreMembres', $this->response()['errors']);
        }

        $this->requestJson('PATCH', '/api/account/profile', ['nombreMembres' => 100000]);
        $this->assertResponseIsSuccessful();
    }

    public function testAccountWithoutAssociationCannotSendAssociationFields(): void
    {
        $this->authenticateAsAdmin();

        $this->requestJson('PATCH', '/api/account/profile', ['nomAssociation' => 'Mairie']);

        $this->assertResponseStatusCodeSame(403);
    }

    public function testAdminUpdatesAnAssociationAndItsContact(): void
    {
        $member = $this->signInAssociationMember(['salles'], 'contact@example.test');
        $associationId = $member->getAssociation()?->getId();
        $this->authenticateAsAdmin();
        // Comme d’une requête à l’autre : l’association est relue avec ses comptes.
        $this->em->clear();

        $this->requestJson('PATCH', '/api/admin/associations/'.$associationId, [
            'nom' => 'Chorale du Bourg',
            'nombreMembres' => 25,
            'categorie' => 'Culture & patrimoine',
            'contact' => ['prenom' => 'Lou', 'nom' => 'Martin', 'telephone' => '0555000000'],
        ]);

        $this->assertResponseIsSuccessful();
        $this->assertJsonContains([
            'nom' => 'Chorale du Bourg',
            'nombreMembres' => 25,
            'categorie' => 'Culture & patrimoine',
            'contact' => ['prenom' => 'Lou', 'nom' => 'Martin', 'email' => 'contact@example.test', 'telephone' => '0555000000'],
        ]);
    }

    public function testAdminCannotGiveTheContactAnEmailAlreadyUsed(): void
    {
        $member = $this->signInAssociationMember(['salles'], 'contact@example.test');
        $associationId = $member->getAssociation()?->getId();
        $this->authenticateAsAdmin('admin@example.test');
        $this->em->clear();

        $this->requestJson('PATCH', '/api/admin/associations/'.$associationId, ['contact' => ['email' => 'admin@example.test']]);

        $this->assertResponseStatusCodeSame(422);
        self::assertArrayHasKey('contact.email', $this->response()['errors']);
    }

    public function testAdminUpdateOfUnknownAssociationReturnsNotFound(): void
    {
        $this->authenticateAsAdmin();

        $this->requestJson('PATCH', '/api/admin/associations/999999', ['nom' => 'Fantôme']);

        $this->assertResponseStatusCodeSame(404);
    }

    public function testAgentsAndAssociationsCannotUseTheAdminUpdate(): void
    {
        $member = $this->signInAssociationMember(['salles']);
        $associationId = $member->getAssociation()?->getId();

        $this->requestJson('PATCH', '/api/admin/associations/'.$associationId, ['nom' => 'Piratée']);
        $this->assertResponseStatusCodeSame(403);

        $this->signInAgent(['ROLE_MAIRIE', 'ROLE_GESTION_SALLE']);
        $this->requestJson('PATCH', '/api/admin/associations/'.$associationId, ['nom' => 'Piratée']);
        $this->assertResponseStatusCodeSame(403);
    }

    public function testAdminUpdateRequiresAuthentication(): void
    {
        $this->assertRequiresAuthentication('PATCH', '/api/admin/associations/1');
    }

    /**
     * @return array<string, mixed>
     */
    private function response(): array
    {
        $data = json_decode((string) $this->client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR);
        self::assertIsArray($data);

        return $data;
    }
}
