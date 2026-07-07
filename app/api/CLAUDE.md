# API Route Handlers

Route handlers in `app/api/`. Every handler follows the same structure, using the
helpers in [`lib/api.ts`](../../lib/api.ts) so auth e tratamento de erro ficam
centralizados (sem `try/catch` repetido).

## Pattern
```ts
import { handleRoute, requireUserId, parseBody, ok } from '@/lib/api'

export const GET = handleRoute(async (request: Request) => {
  const userId = await requireUserId()               // 401 se não autenticado
  return ok(await myService.getAll(userId))          // { data: T }
})

export const POST = handleRoute(async (request: Request) => {
  const userId = await requireUserId()
  const data = await parseBody(request, schema)       // 400 se inválido
  return ok(await myService.create(userId, data), 201)
})
```

`handleRoute` captura os erros: `ZodError`/`ApiError(400)` → 400, `ApiError` →
seu status, qualquer outro → 500 (+ Sentry, sem vazar a mensagem interna).

## Rules
- **Never** query Prisma directly in route handlers
- **Always** use `requireUserId()` — nunca leia `userId` do body (RN03)
- **Always** valide input com Zod (`parseBody` para body; `schema.safeParse` para query params — nunca `.parse`, que lança e vira 500)
- **Não** escreva `try/catch` no handler — deixe o `handleRoute` tratar
- Erros de negócio com status próprio: lance `ApiError`/`NotFound`/`Unprocessable` no **service**, não no handler

## Response shape convention
```ts
// Success
{ data: T }

// Error
{ error: string }
```
