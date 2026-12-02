<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\RoomCategory;
use App\Exception\RoomCategoryInUseException;
use App\Exception\SettingsValidationException;
use App\Service\RoomCategoryService;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\ExpressionLanguage\Expression;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[Route('/api/admin/salles/categories')]
#[IsGranted(new Expression("is_granted('ROLE_ADMIN') or (is_granted('ROLE_MAIRIE') and is_granted('ROLE_GESTION_SALLE'))"))]
final class RoomCategoryAdministrationController extends AbstractController
{
    public function __construct(private readonly RoomCategoryService $categories)
    {
    }

    #[Route('', name: 'admin_room_categories_list', methods: ['GET'])]
    public function list(): JsonResponse
    {
        return $this->json(array_map($this->categories->serialize(...), $this->categories->list()));
    }

    #[Route('', name: 'admin_room_categories_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $this->categories->list();

        return $this->handle(
            fn (): array => $this->categories->serialize($this->categories->create($this->payload($request)['label'] ?? null)),
            Response::HTTP_CREATED,
        );
    }

    #[Route('/{id}', name: 'admin_room_categories_rename', methods: ['PATCH'], requirements: ['id' => '\d+'])]
    public function rename(RoomCategory $category, Request $request): JsonResponse
    {
        return $this->handle(
            fn (): array => $this->categories->serialize($this->categories->rename($category, $this->payload($request)['label'] ?? null)),
        );
    }

    #[Route('/{id}', name: 'admin_room_categories_delete', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function delete(RoomCategory $category): JsonResponse
    {
        try {
            $this->categories->delete($category);
        } catch (RoomCategoryInUseException $exception) {
            return $this->json(
                ['message' => $exception->getMessage(), 'roomCount' => $exception->roomCount],
                Response::HTTP_CONFLICT,
            );
        } catch (SettingsValidationException $exception) {
            return $this->validationError($exception);
        }

        return new JsonResponse(null, Response::HTTP_NO_CONTENT);
    }

    /**
     * @param callable(): array<string, mixed> $action
     */
    private function handle(callable $action, int $status = Response::HTTP_OK): JsonResponse
    {
        try {
            return $this->json($action(), $status);
        } catch (SettingsValidationException $exception) {
            return $this->validationError($exception);
        }
    }

    private function validationError(SettingsValidationException $exception): JsonResponse
    {
        return $this->json(
            ['message' => $exception->getMessage(), 'errors' => $exception->getErrors()],
            Response::HTTP_UNPROCESSABLE_ENTITY,
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Request $request): array
    {
        $payload = json_decode($request->getContent(), true);

        return is_array($payload) ? $payload : [];
    }
}
