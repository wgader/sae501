<?php

namespace App\Tests\Controller;

use App\Entity\Association;

final class AccountProfileControllerTest extends ControllerRouteTestCase
{
    public function testProfileRequiresAuthentication(): void
    {
        $this->assertRequiresAuthentication('GET', '/api/account/profile');
    }

    public function testProfileReturnsTheAuthenticatedUser(): void
    {
        $user = $this->authenticateAsAdmin('profile@example.test');
        $this->client->request('GET', '/api/account/profile');

        $this->assertResponseIsSuccessful();
        $this->assertJsonContains([
            'email' => $user->getEmail(),
            'nom' => 'Admin',
            'prenom' => 'Test',
        ]);
    }

    public function testAssociationBankDetailsAreOnlyAvailableToAssociationMembers(): void
    {
        $member = $this->signInAssociationMember(['subventions']);
        $association = $member->getAssociation();
        self::assertInstanceOf(Association::class, $association);
        $association
            ->setBic('CMCIFRPP')
            ->setIban('FR1420041010050500013M02606');
        $this->em->flush();

        $this->client->request('GET', '/api/account/profile/bank-details');
        $this->assertResponseIsSuccessful();
        $this->assertJsonContains([
            'bic' => 'CMCIFRPP',
            'iban' => 'FR1420041010050500013M02606',
        ]);

        $this->authenticateAsAdmin();
        $this->client->request('GET', '/api/account/profile/bank-details');
        $this->assertResponseStatusCodeSame(403);
    }

    public function testBankDetailsEndpointRequiresAssociationAuthentication(): void
    {
        $this->assertRequiresAuthentication('GET', '/api/account/profile/bank-details');
    }

    public function testMemberWithoutSavedBankDetailsReceivesNullValues(): void
    {
        $this->signInAssociationMember(['subventions']);

        $this->client->request('GET', '/api/account/profile/bank-details');

        $this->assertResponseIsSuccessful();
        $this->assertJsonContains(['bic' => null, 'iban' => null]);
    }

    public function testGeneralProfileDoesNotExposeBankDetails(): void
    {
        $member = $this->signInAssociationMember(['subventions']);
        $association = $member->getAssociation();
        self::assertInstanceOf(Association::class, $association);
        $association
            ->setBic('CMCIFRPP')
            ->setIban('FR1420041010050500013M02606');
        $this->em->flush();

        $this->client->request('GET', '/api/account/profile');
        $this->assertResponseIsSuccessful();
        $data = json_decode((string) $this->client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR);

        self::assertIsArray($data);
        self::assertArrayNotHasKey('bic', $data);
        self::assertArrayNotHasKey('iban', $data);
    }
}
