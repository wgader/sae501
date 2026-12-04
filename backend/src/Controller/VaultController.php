<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\User;
use App\Entity\VaultDocument;
use App\Repository\VaultDocumentRepository;
use App\Security\VaultDocumentVoter;
use App\Service\PrivateDocumentStorage;
use App\Service\PrivateFileResponseFactory;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[Route('/api/associations/me/vault')]
#[IsGranted('ROLE_ASSOCIATION')]
final class VaultController extends AbstractController
{
    /** Plafond de pièces actives par association, pour borner l’espace disque occupé. */
    private const MAX_DOCUMENTS = 50;

    public function __construct(
        private readonly VaultDocumentRepository $vaultRepository,
        private readonly EntityManagerInterface $entityManager,
        private readonly PrivateDocumentStorage $documentStorage,
        private readonly PrivateFileResponseFactory $responseFactory,
    ) {
    }

    // -------------------------------------------------------------------------
    // GET /api/associations/me/vault
    // -------------------------------------------------------------------------

    #[Route('', name: 'api_vault_list', methods: ['GET'])]
    public function list(#[CurrentUser] ?User $user): JsonResponse
    {
        $association = $this->resolveAssociation($user);
        if ($association instanceof JsonResponse) {
            return $association;
        }

        $documents = $this->vaultRepository->findActiveByAssociation($association);

        return $this->json(array_map($this->serialize(...), $documents));
    }

    // -------------------------------------------------------------------------
    // POST /api/associations/me/vault
    // -------------------------------------------------------------------------

    #[Route('', name: 'api_vault_upload', methods: ['POST'])]
    public function upload(Request $request, #[CurrentUser] ?User $user): JsonResponse
    {
        $association = $this->resolveAssociation($user);
        if ($association instanceof JsonResponse) {
            return $association;
        }

        $file = $request->files->get('file');
        if (!$file instanceof UploadedFile) {
            return $this->json(['message' => 'Le fichier est obligatoire.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        if ($this->vaultRepository->countActiveByAssociation($association) >= self::MAX_DOCUMENTS) {
            return $this->json(['message' => sprintf('Le coffre-fort est limité à %d documents : supprimez-en un avant d’en ajouter.', self::MAX_DOCUMENTS)], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $documentType = trim((string) $request->request->get('documentType', 'AUTRE'));
        if (!in_array($documentType, VaultDocument::TYPES, true)) {
            return $this->json(['message' => 'Type de document non reconnu.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $label = trim((string) $request->request->get('label', ''));
        if ('' === $label) {
            return $this->json(['message' => 'Le libellé du document est obligatoire.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }
        if (mb_strlen($label) > 255) {
            return $this->json(['message' => 'Le libellé ne peut pas dépasser 255 caractères.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $expiresAt = $this->parseExpiresAt($request->request->get('expiresAt'));
        if ('error' === $expiresAt) {
            return $this->json(['message' => 'La date d\'expiration est invalide (format attendu : YYYY-MM-DD).'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        try {
            $stored = $this->documentStorage->store($file);
        } catch (\InvalidArgumentException $e) {
            return $this->json(['message' => $e->getMessage()], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $document = new VaultDocument();
        $document->setAssociation($association);
        $document->setDocumentType($documentType);
        $document->setLabel($label);
        $document->setFichierUrl($stored['path']);
        $document->setFichierMetadata((string) json_encode([
            'originalName' => $stored['originalName'],
            'mimeType'     => $stored['mimeType'],
            'size'         => $stored['size'],
        ]));
        $document->setExpiresAt($expiresAt instanceof \DateTimeImmutable ? $expiresAt : null);

        $this->entityManager->persist($document);
        $this->entityManager->flush();

        return $this->json($this->serialize($document), Response::HTTP_CREATED);
    }

    // -------------------------------------------------------------------------
    // PUT /api/associations/me/vault/{id}  — renouvellement
    // -------------------------------------------------------------------------

    #[Route('/{id<\d+>}', name: 'api_vault_renew', methods: ['POST'])]
    public function renew(int $id, Request $request, #[CurrentUser] ?User $user): JsonResponse
    {
        $association = $this->resolveAssociation($user);
        if ($association instanceof JsonResponse) {
            return $association;
        }

        $document = $this->vaultRepository->findOneActiveByIdAndAssociation($id, $association);
        if (null === $document) {
            return $this->json(['message' => 'Document introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $this->denyAccessUnlessGranted(VaultDocumentVoter::MANAGE, $document);

        // Le formulaire est envoyé en multipart : seuls les champs présents sont modifiés.
        $file = $request->files->get('file');
        if (null !== $file && !$file instanceof UploadedFile) {
            return $this->json(['message' => 'Le fichier est invalide.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $updateExpiry = $request->request->has('expiresAt');
        $expiresAt = $updateExpiry ? $this->parseExpiresAt($request->request->get('expiresAt')) : null;
        if ('error' === $expiresAt) {
            return $this->json(['message' => 'La date d\'expiration est invalide (format attendu : YYYY-MM-DD).'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $label = trim((string) $request->request->get('label', ''));
        if (mb_strlen($label) > 255) {
            return $this->json(['message' => 'Le libellé ne peut pas dépasser 255 caractères.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        // Mise à jour du fichier si un nouveau fichier est fourni ; l’ancien est effacé après l’enregistrement.
        $previousPath = null;
        if ($file instanceof UploadedFile) {
            try {
                $stored = $this->documentStorage->store($file);
            } catch (\InvalidArgumentException $e) {
                return $this->json(['message' => $e->getMessage()], Response::HTTP_UNPROCESSABLE_ENTITY);
            }
            $previousPath = $document->getFichierUrl();
            $document->setFichierUrl($stored['path']);
            $document->setFichierMetadata((string) json_encode([
                'originalName' => $stored['originalName'],
                'mimeType'     => $stored['mimeType'],
                'size'         => $stored['size'],
            ]));
        }

        if ('' !== $label) {
            $document->setLabel($label);
        }

        if ($updateExpiry) {
            $document->setExpiresAt($expiresAt instanceof \DateTimeImmutable ? $expiresAt : null);
        }

        $document->setUpdatedAt(new \DateTimeImmutable());
        $this->entityManager->flush();
        $this->removeStoredFile($previousPath);

        return $this->json($this->serialize($document));
    }

    // -------------------------------------------------------------------------
    // DELETE /api/associations/me/vault/{id}
    // -------------------------------------------------------------------------

    #[Route('/{id<\d+>}', name: 'api_vault_delete', methods: ['DELETE'])]
    public function delete(int $id, #[CurrentUser] ?User $user): JsonResponse
    {
        $association = $this->resolveAssociation($user);
        if ($association instanceof JsonResponse) {
            return $association;
        }

        $document = $this->vaultRepository->findOneActiveByIdAndAssociation($id, $association);
        if (null === $document) {
            return $this->json(['message' => 'Document introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $this->denyAccessUnlessGranted(VaultDocumentVoter::MANAGE, $document);

        // La ligne reste (suppression logique) mais le fichier, qui peut contenir un RIB ou des
        // données personnelles, est effacé du disque : rien ne permet plus de le retélécharger.
        $document->setDeletedAt(new \DateTimeImmutable());
        $this->entityManager->flush();
        $this->removeStoredFile($document->getFichierUrl());

        return $this->json(null, Response::HTTP_NO_CONTENT);
    }

    // -------------------------------------------------------------------------
    // GET /api/associations/me/vault/{id}/download
    // -------------------------------------------------------------------------

    #[Route('/{id<\d+>}/download', name: 'api_vault_download', methods: ['GET'])]
    public function download(int $id, #[CurrentUser] ?User $user): BinaryFileResponse|JsonResponse
    {
        $association = $this->resolveAssociation($user);
        if ($association instanceof JsonResponse) {
            return $association;
        }

        $document = $this->vaultRepository->findOneActiveByIdAndAssociation($id, $association);
        if (null === $document) {
            return $this->json(['message' => 'Document introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $filePath = $this->documentStorage->resolve((string) $document->getFichierUrl());
        if (null === $filePath) {
            return $this->json(['message' => 'Fichier introuvable sur le serveur.'], Response::HTTP_NOT_FOUND);
        }

        $metadata     = json_decode($document->getFichierMetadata() ?? '', true);
        $metadata     = is_array($metadata) ? $metadata : [];
        $originalName = is_string($metadata['originalName'] ?? null) ? $metadata['originalName'] : null;
        $mimeType     = is_string($metadata['mimeType'] ?? null) && $this->documentStorage->isAllowedMimeType($metadata['mimeType'])
            ? $metadata['mimeType']
            : 'application/octet-stream';

        return $this->responseFactory->attachment($filePath, $mimeType, $originalName, 'vault');
    }

    // -------------------------------------------------------------------------
    // GET /api/associations/me/vault/usable  — pour les formulaires de démarches
    // -------------------------------------------------------------------------

    #[Route('/usable', name: 'api_vault_usable', methods: ['GET'])]
    public function usable(#[CurrentUser] ?User $user): JsonResponse
    {
        $association = $this->resolveAssociation($user);
        if ($association instanceof JsonResponse) {
            return $association;
        }

        $documents = $this->vaultRepository->findUsableByAssociation($association);

        return $this->json(array_map($this->serialize(...), $documents));
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    /**
     * Résout l'association de l'utilisateur courant ou retourne une JsonResponse d'erreur.
     */
    private function resolveAssociation(?User $user): \App\Entity\Association|JsonResponse
    {
        if (null === $user) {
            return $this->json(['message' => 'Authentification requise.'], Response::HTTP_UNAUTHORIZED);
        }

        $association = $user->getAssociation();
        if (null === $association) {
            return $this->json(['message' => "Votre compte n'est rattaché à aucune association."], Response::HTTP_FORBIDDEN);
        }

        return $association;
    }

    /** Efface un fichier remplacé ou supprimé ; un échec ne doit pas annuler l’opération déjà enregistrée. */
    private function removeStoredFile(?string $relativePath): void
    {
        if (null === $relativePath || '' === $relativePath) {
            return;
        }

        try {
            $this->documentStorage->delete($relativePath);
        } catch (\RuntimeException) {
        }
    }

    /**
     * Parse une date d'expiration au format YYYY-MM-DD.
     * Retourne null si la valeur est absente, \DateTimeImmutable si valide, 'error' si invalide.
     */
    private function parseExpiresAt(mixed $value): \DateTimeImmutable|null|string
    {
        if (null === $value || '' === $value) {
            return null;
        }

        if (!is_string($value) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            return 'error';
        }

        $date = \DateTimeImmutable::createFromFormat('Y-m-d', $value);
        if (false === $date) {
            return 'error';
        }

        return new \DateTimeImmutable($date->format('Y-m-d'));
    }

    /**
     * Sérialise un VaultDocument pour la réponse JSON.
     *
     * @return array<string, mixed>
     */
    private function serialize(VaultDocument $document): array
    {
        $metadata = json_decode($document->getFichierMetadata() ?? '', true);
        $metadata = is_array($metadata) ? $metadata : [];

        return [
            'id'           => $document->getId(),
            'documentType' => $document->getDocumentType(),
            'label'        => $document->getLabel(),
            'status'       => $document->computeStatus(),
            'expiresAt'    => $document->getExpiresAt()?->format('Y-m-d'),
            'createdAt'    => $document->getCreatedAt()?->format(\DateTimeInterface::ATOM),
            'updatedAt'    => $document->getUpdatedAt()?->format(\DateTimeInterface::ATOM),
            'originalName' => $metadata['originalName'] ?? null,
            'mimeType'     => $metadata['mimeType'] ?? null,
            'size'         => $metadata['size'] ?? null,
        ];
    }
}
