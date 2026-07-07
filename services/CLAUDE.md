# Services Layer

Business logic lives here. Called by route handlers, never by components.

## Rules
- Validate business rules here (not in route handlers or repositories)
- Always receive `userId` as a parameter — never read from request body
- Throw `ApiError` (ou os helpers `NotFound`/`Unprocessable`/`Forbidden`/`BadRequest` de [`lib/errors.ts`](../lib/errors.ts)) com o status HTTP correto; o `handleRoute` converte em resposta. Ex.: `throw NotFound('Transação não encontrada')`
- Use `prisma.$transaction()` for operations that touch multiple tables (RN07)

## Files
- `transaction.service.ts` — create, update, soft-delete, list with filters
- `category.service.ts` — CRUD + guards: no delete on default or categories with transactions (RN04)
- `dashboard.service.ts` — aggregation: summary, category breakdown, monthly evolution, recent transactions, banks summary (queries Prisma directly — camada service+data combinada)
- `profile.service.ts` — getProfile (stats), updateName, changePassword (bcrypt compare + rehash)
- `import.service.ts` — preview (parse CSV + resolve categorias) e confirm (valida ownership + bulk insert)
- `fixed-expense.service.ts` — CRUD + toggle isActive + runCron (generates `Transaction` with `source: "auto"`, advances `nextDueDate`, RN05)
- `saving-plan.service.ts` — CRUD for saving plans; `create`/`update` also upsert the current-month `SavingPlanSnapshot` (via `monthYearBRT`) inside `prisma.$transaction()` when `currentAmount` changes (RN07, FR-003)
- `saving-plan-snapshot.service.ts` — `listHistory` (RN03-checked), `upsertCurrentMonth`, `runMonthlySnapshot` (cron, FR-004/FR-005); exports `monthYearBRT` helper

## Pattern
```ts
export const myService = {
  async doSomething(userId: string, data: ValidatedInput) {
    // 1. Business rule checks
    // 2. Call repository
    // 3. Return result
  }
}
```
