<?php

declare(strict_types=1);

namespace App\Tests\Controller;

final class RoomCategoryAdministrationControllerTest extends ControllerRouteTestCase
{
    public function testRoomCategoriesRequireAdminAuthentication(): void
    {
        $this->assertRequiresAuthentication('GET', '/api/admin/salles/categories');
    }

    public function testRoomManagerCanCreateRenameAndDeleteAnUnusedCategory(): void
    {
        $this->signInAgent(['ROLE_MAIRIE', 'ROLE_GESTION_SALLE']);

        $this->requestJson('POST', '/api/admin/salles/categories', ['label' => 'Salle culturelle']);
        $this->assertResponseStatusCodeSame(201);
        $created = json_decode((string) $this->client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR);
        self::assertSame('salle-culturelle', $created['code']);
        self::assertSame(0, $created['roomCount']);

        $this->requestJson('PATCH', '/api/admin/salles/categories/'.$created['id'], ['label' => 'Espace culturel']);
        $this->assertResponseIsSuccessful();
        $this->assertJsonContains(['code' => 'salle-culturelle', 'label' => 'Espace culturel']);

        $this->client->request('DELETE', '/api/admin/salles/categories/'.$created['id']);
        $this->assertResponseStatusCodeSame(204);
    }

    public function testRoomCategoryCannotBeDeletedWhileUsedByARoom(): void
    {
        $this->authenticateAsAdmin();
        $this->requestJson('POST', '/api/admin/salles/categories', ['label' => 'Salle de danse']);
        $category = json_decode((string) $this->client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR);

        $this->requestJson('POST', '/api/admin/salles', [
            'nom' => 'Studio de danse',
            'adresse' => '2 rue des Arts, 87220 Feytiat',
            'capaciteMax' => 40,
            'accesPmr' => false,
            'equipementsInclus' => [],
            'typologie' => $category['code'],
        ]);
        $this->assertResponseStatusCodeSame(201);

        $this->client->request('DELETE', '/api/admin/salles/categories/'.$category['id']);

        $this->assertResponseStatusCodeSame(409);
        $this->assertJsonContains(['roomCount' => 1]);
    }

    public function testTheLastRoomCategoryCannotBeDeleted(): void
    {
        $this->authenticateAsAdmin();
        $this->client->request('GET', '/api/admin/salles/categories');
        $categories = json_decode((string) $this->client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR);

        foreach (array_slice($categories, 0, -1) as $category) {
            $this->client->request('DELETE', '/api/admin/salles/categories/'.$category['id']);
            $this->assertResponseStatusCodeSame(204);
        }

        $lastCategory = $categories[array_key_last($categories)];
        $this->client->request('DELETE', '/api/admin/salles/categories/'.$lastCategory['id']);

        $this->assertResponseStatusCodeSame(422);
        $this->assertJsonContains(['errors' => ['category' => 'Le catalogue doit garder au moins une typologie.']]);
    }

    public function testRoomCategoryRejectsAnEmptyLabelAndOtherAdminModules(): void
    {
        $this->signInAgent(['ROLE_MAIRIE', 'ROLE_GESTION_MATERIEL']);
        $this->requestJson('GET', '/api/admin/salles/categories');
        $this->assertResponseStatusCodeSame(403);

        $this->authenticateAsAdmin('admin-categories@example.test');
        $this->requestJson('POST', '/api/admin/salles/categories', ['label' => '  ']);

        $this->assertResponseStatusCodeSame(422);
        $this->assertJsonContains(['errors' => ['label' => 'Le nom de la typologie est obligatoire.']]);
    }
}
