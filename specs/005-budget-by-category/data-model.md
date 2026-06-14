# Data Model — Orçamento por Categoria (Budget)

## 1. Prisma Model — `Budget`

Novo model adicionado a `prisma/schema.prisma`, na seção entre `FixedExpense`
e `SavingPlan` (mesma área dos models que pertencem ao usuário e a uma
categoria):

```prisma
// =============================================================================
// BUDGET
// Limite de gasto mensal por categoria, definido pelo usuário.
// =============================================================================
model Budget {
  id        String   @id @default(cuid())
  amount    Decimal  @db.Decimal(12, 2)  // limite mensal — sempre positivo
  month     Int      // 1-12, em America/Sao_Paulo
  year      Int      // em America/Sao_Paulo

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relações
  userId     String
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  categoryId String
  category   Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)

  // Um único orçamento por usuário/categoria/mês/ano — FR-014
  @@unique([userId, categoryId, month, year])
  @@index([userId, month, year])
  @@map("budgets")
}
```

### Alterações em models existentes

- `User`: adicionar `budgets Budget[]` ao bloco de relações.
- `Category`: adicionar `budgets Budget[]` ao bloco de relações.

### Campos

| Campo      | Tipo     | Regras |
|------------|----------|--------|
| `id`       | String (cuid) | gerado |
| `amount`   | Decimal(12,2) | > 0 e <= 999999.99 (FR-010) |
| `month`    | Int | 1–12 |
| `year`     | Int | >= 2000 |
| `userId`   | String | FK → `User`, `onDelete: Cascade` |
| `categoryId` | String | FK → `Category`, `onDelete: Cascade` |
| `createdAt`/`updatedAt` | DateTime | automáticos |

### Relacionamentos

- **User 1:N Budget** — `onDelete: Cascade` (exclusão de usuário remove seus orçamentos).
- **Category 1:N Budget** — `onDelete: Cascade` (exclusão de categoria remove
  seus orçamentos — ver `research.md` item 1, Edge Case sobre exclusão de
  categoria com orçamento vinculado).
- **Budget ↔ Transaction**: relação indireta — `Transaction.categoryId` +
  `Transaction.date` (convertido para `{month, year}` via `getPeriodRangeUTC`)
  determinam quais transações compõem o "gasto real" (`spent`) de um
  `Budget`. Não há FK direta.

### Transições de estado

- **Criar**: `prisma.budget.upsert` por `@@unique([userId, categoryId, month,
  year])` — se não existir, cria; se existir, atualiza `amount` (FR-006,
  FR-014).
- **Remover**: `prisma.budget.delete` por `id` (verificado contra `userId`).
  Categoria volta a aparecer na seção "Sem orçamento" no próximo carregamento
  — não afeta transações já registradas (Edge Case correspondente).
- **Replicar**: `prisma.budget.createMany({ skipDuplicates: true })` —
  apenas cria orçamentos para categorias do mês anterior que **não** têm
  orçamento no mês de destino (FR-009).

---

## 2. View Models (tipos TypeScript em `types/index.ts`)

Adicionados após o bloco `// ─── Relatórios (specs/004-monthly-reports-export) ───`,
em uma nova seção `// ─── Orçamento (specs/005-budget-by-category) ───`.

```ts
// Item de categoria COM orçamento definido no período
export interface BudgetOverviewItem {
  budgetId: string
  categoryId: string
  categoryName: string
  categoryIcon: string
  categoryColor: string
  amount: number        // limite definido (Budget.amount)
  spent: number         // gasto real no período
  percentage: number    // (spent / amount) * 100, arredondado
  remaining: number     // amount - spent (pode ser negativo se excedido)
  status: BudgetStatus  // 'ok' | 'warning' | 'exceeded'
}

// Item de categoria SEM orçamento definido no período
export interface NoBudgetCategoryItem {
  categoryId: string
  categoryName: string
  categoryIcon: string
  categoryColor: string
  spent: number         // gasto real no período
}

// Resumo geral do período (FR-007)
export interface BudgetSummary {
  totalBudgeted: number // soma de amount de todas as categorias orçadas
  totalSpent: number    // soma do gasto real de TODAS as categorias com despesas
}

// Resposta de GET /api/budget
export interface BudgetOverviewResponse {
  month: number
  year: number
  budgeted: BudgetOverviewItem[]
  noBudget: NoBudgetCategoryItem[]
  summary: BudgetSummary
}

// Estado visual da barra de progresso (FR-004)
export type BudgetStatus = 'ok' | 'warning' | 'exceeded'
//  'ok'       → 0–79%   → var(--status-income)
//  'warning'  → 80–99%  → var(--status-warn)
//  'exceeded' → >=100%  → var(--status-expense)

// Payload de POST /api/budget (criar/editar)
export interface BudgetUpsertInput {
  categoryId: string
  amount: number
  month: number
  year: number
}

// Resultado de POST /api/budget/replicate
export interface BudgetReplicateResult {
  replicated: number // quantidade de orçamentos criados
}

// Alerta retornado por transaction create/update quando aplicável (FR-011/FR-012)
export interface BudgetAlert {
  categoryId: string
  categoryName: string
  amount: number
  spent: number
  percentage: number
  status: 'warning' | 'exceeded'
}
```

### Regras de cálculo (FR-002, FR-003, FR-004)

- `spent` = soma de `Transaction.amount` onde `type = 'EXPENSE'`,
  `deletedAt = null`, `categoryId` igual, `date` dentro de
  `getPeriodRangeUTC(month, year)`.
- `percentage = amount > 0 ? round((spent / amount) * 100) : 0`.
- `remaining = amount - spent` (exibido como "valor restante" se positivo,
  "valor excedido" se negativo — formatação na camada de UI).
- `status`:
  - `percentage < 80` → `'ok'`
  - `80 <= percentage < 100` → `'warning'`
  - `percentage >= 100` → `'exceeded'`

### Validação (`lib/validations/budget.ts`)

```ts
export const budgetUpsertSchema = z.object({
  categoryId: z.string().min(1, 'Categoria é obrigatória'),
  amount: z.coerce.number()
    .positive('Valor deve ser positivo')
    .max(999999.99, 'Valor máximo é R$ 999.999,99'),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000),
})

export const budgetQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000),
})

export const budgetReplicateSchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000),
})
```
