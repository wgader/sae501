<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Entity\VaultDocument;
use App\Tests\Fixtures\UploadFixtures;
use Symfony\Component\Filesystem\Filesystem;
use Symfony\Component\HttpFoundation\File\UploadedFile;

/**
 * Coffre-fort documentaire d’une association : /api/associations/me/vault.
 */
final class VaultControllerTest extends ControllerRouteTestCase
{
    private const URI = '/api/associations/me/vault';

    private UploadFixtures $fixtures;
    private string $storageDirectory;

    protected function setUp(): void
    {
        parent::setUp();

        $this->fixtures = new UploadFixtures();
        $storageDirectory = static::getContainer()->getParameter('app.private_document_directory');
        self::assertIsString($storageDirectory);
        $this->storageDirectory = $storageDirectory;
        (new Filesystem())->remove($this->storageDirectory);
    }

    protected function tearDown(): void
    {
        $this->fixtures->remove();
        (new Filesystem())->remove($this->storageDirectory);

        parent::tearDown();
    }

    public function testListRequiresAuthentication(): void
    {
        $this->assertRequiresAuthentication('GET', self::URI);
    }

    public function testTownHallAgentIsForbidden(): void
    {
        $this->authenticateAsAdmin();

        $this->client->request('GET', self::URI);

        $this->assertResponseStatusCodeSame(403);
    }

    public function testOwnerUploadsListsAndDownloadsADocument(): void
    {
        $this->signInAssociationMember([]);

        $this->upload($this->fixtures->pdf('Assurance 2027.pdf'), ['documentType' => 'ASSURANCE', 'label' => 'Assurance 2027', 'expiresAt' => '2099-01-31']);

        $this->assertResponseStatusCodeSame(201);
        $this->assertJsonContains(['documentType' => 'ASSURANCE', 'label' => 'Assurance 2027', 'expiresAt' => '2099-01-31', 'status' => 'VALID', 'originalName' => 'Assurance 2027.pdf']);
        $content = (string) $this->client->getResponse()->getContent();
        self::assertStringNotContainsString('fichierUrl', $content);
        self::assertStringNotContainsString($this->storageDirectory, $content);
        $id = $this->decodedResponse()['id'];

        $this->client->request('GET', self::URI);
        $this->assertResponseIsSuccessful();
        self::assertCount(1, $this->decodedResponse());

        $this->client->request('GET', self::URI.'/'.$id.'/download');
        $this->assertResponseIsSuccessful();
        self::assertStringContainsString('attachment', (string) $this->client->getResponse()->headers->get('Content-Disposition'));
    }

    public function testAnotherAssociationCannotSeeOrTouchTheDocument(): void
    {
        $this->signInAssociationMember([], 'proprietaire@example.test');
        $this->upload($this->fixtures->pdf(), ['documentType' => 'RIB', 'label' => 'RIB']);
        $id = $this->decodedResponse()['id'];

        $this->signInAssociationMember([], 'voisine@example.test');

        $this->client->request('GET', self::URI);
        self::assertSame([], $this->decodedResponse());

        $this->client->request('GET', self::URI.'/'.$id.'/download');
        $this->assertResponseStatusCodeSame(404);

        $this->client->request('POST', self::URI.'/'.$id, ['label' => 'Piraté']);
        $this->assertResponseStatusCodeSame(404);

        $this->client->request('DELETE', self::URI.'/'.$id);
        $this->assertResponseStatusCodeSame(404);

        $document = $this->em->getRepository(VaultDocument::class)->find($id);
        self::assertInstanceOf(VaultDocument::class, $document);
        self::assertSame('RIB', $document->getLabel());
        self::assertNull($document->getDeletedAt());
    }

    public function testUploadValidation(): void
    {
        $this->signInAssociationMember([]);

        $this->client->request('POST', self::URI, ['documentType' => 'AUTRE', 'label' => 'Sans fichier']);
        $this->assertResponseStatusCodeSame(422);

        $this->upload($this->fixtures->pdf(), ['documentType' => 'INCONNU', 'label' => 'Pièce']);
        $this->assertResponseStatusCodeSame(422);

        $this->upload($this->fixtures->pdf(), ['documentType' => 'AUTRE', 'label' => '   ']);
        $this->assertResponseStatusCodeSame(422);

        $this->upload($this->fixtures->pdf(), ['documentType' => 'AUTRE', 'label' => 'Pièce', 'expiresAt' => '31/01/2099']);
        $this->assertResponseStatusCodeSame(422);

        $this->upload($this->fixtures->file('<html><script>alert(1)</script></html>', 'piece.pdf'), ['documentType' => 'AUTRE', 'label' => 'Pièce']);
        $this->assertResponseStatusCodeSame(422);

        self::assertSame(0, $this->em->getRepository(VaultDocument::class)->count([]));
        $this->assertStorageIsEmpty();
    }

    public function testRenewWithoutExpiryKeepsTheExistingDate(): void
    {
        $this->signInAssociationMember([]);
        $this->upload($this->fixtures->pdf(), ['documentType' => 'ASSURANCE', 'label' => 'Assurance', 'expiresAt' => '2099-01-31']);
        $id = $this->decodedResponse()['id'];

        $this->client->request('POST', self::URI.'/'.$id, ['label' => 'Assurance renouvelée']);

        $this->assertResponseIsSuccessful();
        $this->assertJsonContains(['label' => 'Assurance renouvelée', 'expiresAt' => '2099-01-31']);
    }

    public function testRenewWithANewFileErasesThePreviousOne(): void
    {
        $this->signInAssociationMember([]);
        $this->upload($this->fixtures->pdf('ancien.pdf'), ['documentType' => 'STATUTS', 'label' => 'Statuts']);
        $id = $this->decodedResponse()['id'];
        $previousPath = $this->storedPath($id);

        $this->client->request('POST', self::URI.'/'.$id, ['expiresAt' => ''], ['file' => $this->fixtures->pdf('nouveau.pdf')]);

        $this->assertResponseIsSuccessful();
        $this->assertJsonContains(['originalName' => 'nouveau.pdf', 'expiresAt' => null]);
        self::assertFileDoesNotExist($previousPath);
        self::assertFileExists($this->storedPath($id));
    }

    public function testDeleteHidesTheDocumentAndErasesItsFile(): void
    {
        $this->signInAssociationMember([]);
        $this->upload($this->fixtures->pdf(), ['documentType' => 'RIB', 'label' => 'RIB']);
        $id = $this->decodedResponse()['id'];
        $path = $this->storedPath($id);

        $this->client->request('DELETE', self::URI.'/'.$id);

        $this->assertResponseStatusCodeSame(204);
        self::assertFileDoesNotExist($path);
        $this->client->request('GET', self::URI.'/'.$id.'/download');
        $this->assertResponseStatusCodeSame(404);
    }

    public function testUsableListExcludesExpiredDocuments(): void
    {
        $this->signInAssociationMember([]);
        $this->upload($this->fixtures->pdf(), ['documentType' => 'ASSURANCE', 'label' => 'Valide', 'expiresAt' => '2099-01-31']);
        $this->upload($this->fixtures->pdf(), ['documentType' => 'ASSURANCE', 'label' => 'Expirée', 'expiresAt' => '2020-01-31']);

        $this->client->request('GET', self::URI.'/usable');

        $this->assertResponseIsSuccessful();
        $labels = array_column($this->decodedResponse(), 'label');
        self::assertSame(['Valide'], $labels);
    }

    /**
     * @param array<string, string> $parameters
     */
    private function upload(UploadedFile $file, array $parameters): void
    {
        $this->client->request('POST', self::URI, $parameters, ['file' => $file], ['HTTP_ACCEPT' => 'application/json']);
    }

    /** @return array<mixed> */
    private function decodedResponse(): array
    {
        $data = json_decode((string) $this->client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR);
        self::assertIsArray($data);

        return $data;
    }

    private function storedPath(int $id): string
    {
        $this->em->clear();
        $document = $this->em->getRepository(VaultDocument::class)->find($id);
        self::assertInstanceOf(VaultDocument::class, $document);

        return $this->storageDirectory.'/'.$document->getFichierUrl();
    }

    private function assertStorageIsEmpty(): void
    {
        $storedFiles = is_dir($this->storageDirectory) ? (glob($this->storageDirectory.'/*/*/*') ?: []) : [];

        self::assertSame([], $storedFiles, 'Aucun fichier ne doit rester dans le stockage privé.');
    }
}
