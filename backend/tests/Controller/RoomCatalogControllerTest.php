<?php

declare(strict_types=1);

namespace App\Tests\Controller;

final class RoomCatalogControllerTest extends ControllerRouteTestCase
{
    public function testAssociationWithRoomModuleCanLoadTheDynamicRoomCategories(): void
    {
        $this->signInAssociationMember(['salles']);
        $this->client->request('GET', '/api/rooms/categories');

        $this->assertResponseIsSuccessful();
        $this->assertJsonContains([
            ['code' => 'gymnase', 'label' => 'Gymnase'],
            ['code' => 'salle_polyvalente', 'label' => 'Salle polyvalente'],
            ['code' => 'salle_reunion', 'label' => 'Salle de réunion'],
        ]);
    }

    public function testAssociationWithoutRoomModuleCannotLoadRoomCategories(): void
    {
        $this->signInAssociationMember([]);
        $this->client->request('GET', '/api/rooms/categories');

        $this->assertResponseStatusCodeSame(403);
    }
}
