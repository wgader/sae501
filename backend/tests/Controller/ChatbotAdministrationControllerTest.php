<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Entity\ChatbotUnresolvedQuestion;

final class ChatbotAdministrationControllerTest extends ControllerRouteTestCase
{
    public function testRoutesRequireAuthentication(): void
    {
        $this->assertRequiresAuthentication('GET', '/api/admin/chatbot/settings');
        $this->assertRequiresAuthentication('GET', '/api/admin/chatbot/unresolved');
    }

    public function testAssociationsAndAgentsCannotReadUnresolvedQuestions(): void
    {
        $this->signInAssociationMember(['materiel']);
        $this->client->request('GET', '/api/admin/chatbot/unresolved');
        $this->assertResponseStatusCodeSame(403);

        $this->signInAgent(['ROLE_GESTION_MATERIEL']);
        $this->client->request('GET', '/api/admin/chatbot/unresolved');
        $this->assertResponseStatusCodeSame(403);
    }

    public function testAdminUpdatesSupportContact(): void
    {
        $this->authenticateAsAdmin();

        $this->client->request('GET', '/api/admin/chatbot/settings');
        $this->assertResponseIsSuccessful();
        $this->assertJsonContains(['email' => 'contact@ville-feytiat.fr', 'phone' => null, 'hours' => null]);

        $this->requestJson('PUT', '/api/admin/chatbot/settings', [
            'email' => 'vie.associative@example.fr',
            'phone' => '05 55 00 00 00',
            'hours' => 'Du lundi au vendredi, 9 h – 12 h',
        ]);
        $this->assertResponseIsSuccessful();
        $this->assertJsonContains(['email' => 'vie.associative@example.fr', 'phone' => '05 55 00 00 00']);
    }

    public function testSupportContactIsValidated(): void
    {
        $this->authenticateAsAdmin();

        $this->requestJson('PUT', '/api/admin/chatbot/settings', [
            'email' => 'pas-un-email',
            'phone' => '<script>',
            'hours' => str_repeat('a', 256),
        ]);

        $this->assertResponseStatusCodeSame(422);
        $data = json_decode((string) $this->client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR);
        self::assertSame(['email', 'phone', 'hours'], array_keys($data['errors']));
    }

    public function testAdminListsAndDeletesUnresolvedQuestions(): void
    {
        $question = new ChatbotUnresolvedQuestion('Peut-on louer la salle des fêtes pour un mariage ?');
        $this->em->persist($question);
        $this->em->flush();
        $this->authenticateAsAdmin();

        $this->client->request('GET', '/api/admin/chatbot/unresolved');
        $this->assertResponseIsSuccessful();
        $this->assertJsonContains(['total' => 1, 'retentionDays' => 90, 'items' => [['question' => 'Peut-on louer la salle des fêtes pour un mariage ?']]]);

        $this->client->request('DELETE', '/api/admin/chatbot/unresolved/'.$question->getId());
        $this->assertResponseStatusCodeSame(204);

        $this->client->request('DELETE', '/api/admin/chatbot/unresolved/'.$question->getId());
        $this->assertResponseStatusCodeSame(404);
    }
}
