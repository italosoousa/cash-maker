# Data Model: Múltiplas Contas Financeiras e Patrimônio Líquido (Net Worth)

## Account (nova tabela `accounts`)

Conta financeira do usuário (Conta Corrente, Poupança, Cartão de Crédito,
Carteira ou Investimento).

| Campo | Tipo Prisma | Notas |
|---|---|---|
| `id` | `String @id @default(cuid())` | |
| `userId` | `String` | FK → `User.id`, `onDelete: Cascade` (RN03) |
| `name` | `String` | Nome dado pelo usuário (ex.: "Nubank", "Carteira") |
| `type` | `AccountType` | `CHECKING \| SAVINGS \| CREDIT_CARD \| WALLET \| INVESTMENT` |
| `balance` | `Decimal @db.Decimal(12, 2) @default(0)` | **Saldo-base**: saldo inicial informado na criação, OU valor manualmente atualizado pelo usuário (Investimento — FR-005). Ver fórmula de saldo abaixo. |
| `creditLimit` | `Decimal? @db.Decimal(12, 2)` | Somente relevante para `CREDIT_CARD`. `null` = sem limite cadastrado (FR-004) |
| `color` | `String?` | Hex color para identificação visual (`--acc-color`), mesmo padrão de `Category.color` |
| `isActive` | `Boolean @default(true)` | `false` = oculta do grid e do cálculo de patrimônio líquido (FR-019), histórico permanece acessível |
| `createdAt` | `DateTime @default(now())` | |
| `updatedAt` | `DateTime @updatedAt` | |

### Relações

```prisma
model Account {
  id          String      @id @default(cuid())
  name        String
  type        AccountType
  balance     Decimal     @db.Decimal(12, 2) @default(0)
  creditLimit Decimal?    @db.Decimal(12, 2)
  color       String?
  isActive    Boolean     @default(true)
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  userId String
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  // Transações onde esta conta é a origem (INCOME/EXPENSE/TRANSFER)
  transactions Transaction[] @relation("AccountTransactions")
  // Transações de transferência onde esta conta é o destino
  transfersIn  Transaction[] @relation("TransferDestination")

  @@index([userId])
  @@map("accounts")
}

enum AccountType {
  CHECKING
  SAVINGS
  CREDIT_CARD
  WALLET
  INVESTMENT
}
```

### Validation rules

- `name`: obrigatório, 1–80 caracteres.
- `type`: obrigatório, um dos 5 valores do enum (imutável após criação —
  trocar o tipo de uma conta existente está fora de escopo).
- `balance`: opcional na criação (default `0`); editável depois via PATCH
  (usado como "saldo inicial" na criação e como "atualização manual" para
  Investimento — FR-005).
- `creditLimit`: opcional; se informado, deve ser `>= 0`. Aceito para
  qualquer tipo no schema, mas a UI só exibe o campo para `CREDIT_CARD`
  (FR-004 só usa `creditLimit` para esse tipo).
- `color`: opcional, formato hex (`#RRGGBB`).
- `isActive`: não informável na criação (sempre `true`); alterável via PATCH
  `{ isActive: false }` (desativação — FR-019) ou `{ isActive: true }`
  (reativação).

## Transaction (extensão da tabela `transactions`)

| Campo | Mudança |
|---|---|
| `type` | `TransactionType` ganha o valor `TRANSFER` (além de `INCOME`/`EXPENSE` existentes) |
| `categoryId` | passa de `String` (obrigatório) para `String?` (opcional) — `null` apenas para `type = TRANSFER` |
| `category` | passa de `Category` para `Category?` (`onDelete` permanece o padrão existente) |
| `accountId` | **novo**, `String?` — conta de origem (qualquer `type`); `null` = transação sem conta associada (compatibilidade com dados pré-existentes — FR-002) |
| `account` | **novo**, `Account?` relation `"AccountTransactions"`, `onDelete: SetNull` (excluir conta sem transações vinculadas nunca afeta esta FK na prática — ver FR-013, mas `SetNull` é o comportamento seguro caso uma conta seja excluída por outro caminho) |
| `toAccountId` | **novo**, `String?` — conta de destino, **somente** para `type = TRANSFER` |
| `toAccount` | **novo**, `Account?` relation `"TransferDestination"`, `onDelete: SetNull` |

```prisma
model Transaction {
  // ...campos existentes inalterados (id, amount, description, date, notes,
  // source, importFrom, bank, deletedAt, createdAt, updatedAt, userId,
  // fixedExpenseId)...

  type       TransactionType   // INCOME | EXPENSE | TRANSFER

  categoryId String?
  category   Category? @relation(fields: [categoryId], references: [id])

  accountId   String?
  account     Account? @relation("AccountTransactions", fields: [accountId], references: [id])

  toAccountId String?
  toAccount   Account? @relation("TransferDestination", fields: [toAccountId], references: [id])

  @@index([accountId])
  @@index([toAccountId])
}
```

### Validation rules (Zod — `lib/validations/transaction.ts`)

- `type`: `'INCOME' | 'EXPENSE' | 'TRANSFER'`.
- `categoryId`: obrigatório quando `type !== 'TRANSFER'`; deve estar
  ausente/`null` quando `type === 'TRANSFER'` (`.refine()`).
- `accountId`: opcional para `INCOME`/`EXPENSE` (FR-002); **obrigatório**
  para `TRANSFER` (conta de origem).
- `toAccountId`: deve estar ausente para `INCOME`/`EXPENSE`; **obrigatório**
  para `TRANSFER` (conta de destino).
- `accountId !== toAccountId` quando `type === 'TRANSFER'` (FR-014 — mensagem
  de erro "Conta de origem e destino devem ser diferentes").
- Validação de propriedade (`account.service`/`transaction.service`):
  `accountId` e `toAccountId`, quando informados, devem pertencer a uma
  `Account` com `userId` igual ao da sessão (RN03) — senão `404`.

### Fórmula de saldo de conta (FR-003, FR-004, FR-005)

```
saldo(conta) = conta.balance
             + Σ amount  [accountId = conta.id,  type = INCOME,   deletedAt: null]
             − Σ amount  [accountId = conta.id,  type = EXPENSE,  deletedAt: null]
             − Σ amount  [accountId = conta.id,  type = TRANSFER, deletedAt: null]   // saída
             + Σ amount  [toAccountId = conta.id, type = TRANSFER, deletedAt: null]  // entrada
```

- **Conta Corrente / Poupança / Carteira / Investimento**: `saldo(conta)` é o
  saldo disponível (positivo = ativo).
- **Cartão de Crédito**: "fatura atual" (saldo devedor) = `max(0,
  −saldo(conta))`. Se `saldo(conta) >= 0` (cartão "adiantado"), a fatura é
  `0` e a conta não contribui para o passivo nem para o ativo no patrimônio
  líquido (caso de borda documentado em `quickstart.md`).
- **Limite disponível** (FR-004) = `creditLimit − fatura atual`, somente
  exibido quando `creditLimit` não é `null`.

### Patrimônio Líquido (FR-007)

Calculado sobre as contas com `isActive: true` do usuário:

```
ativos      = Σ saldo(conta)            para type IN (CHECKING, SAVINGS, WALLET, INVESTMENT)
passivos    = Σ max(0, −saldo(conta))   para type = CREDIT_CARD
netWorth    = ativos − passivos
```

`netWorth < 0` → card "Patrimônio Líquido" exibido com o tratamento visual de
alerta de RN01 (`var(--status-expense)`), igual ao saldo negativo do
dashboard.

## NetWorthSnapshot (nova tabela `net_worth_snapshots`)

Registro mensal do patrimônio líquido do usuário — mesmo padrão de
`SavingPlanSnapshot`.

| Campo | Tipo Prisma | Notas |
|---|---|---|
| `id` | `String @id @default(cuid())` | |
| `userId` | `String` | FK → `User.id`, `onDelete: Cascade` |
| `netWorth` | `Decimal @db.Decimal(12, 2)` | `ativos − passivos` no momento do snapshot |
| `assets` | `Decimal @db.Decimal(12, 2)` | Soma dos ativos no momento do snapshot |
| `liabilities` | `Decimal @db.Decimal(12, 2)` | Soma dos passivos no momento do snapshot |
| `month` | `Int` | 1–12, calculado em `America/Sao_Paulo` |
| `year` | `Int` | calculado em `America/Sao_Paulo` |
| `createdAt` | `DateTime @default(now())` | |
| `updatedAt` | `DateTime @updatedAt` | Atualizado sempre que o snapshot do mês é sobrescrito |

```prisma
model NetWorthSnapshot {
  id          String   @id @default(cuid())
  netWorth    Decimal  @db.Decimal(12, 2)
  assets      Decimal  @db.Decimal(12, 2)
  liabilities Decimal  @db.Decimal(12, 2)
  month       Int
  year        Int

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  userId String
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, month, year])
  @@index([userId])
  @@map("net_worth_snapshots")
}
```

### Constraints e regras

- **Unicidade**: `@@unique([userId, month, year])` — no máximo um snapshot
  por usuário por mês/ano; toda gravação usa `upsert`.
- **Isolamento de dados** (RN03): leitura via
  `GET /api/accounts/net-worth/snapshots` filtra `userId` da sessão.
- **Sem retenção/expiração**: nenhum job remove snapshots antigos
  (assumption, mesmo padrão de `SavingPlanSnapshot`).
- **Ciclo de vida**:

| Gatilho | Ação | Requisito |
|---|---|---|
| Cron diário (`/api/cron/fixed-expenses`), apenas quando a data BRT é dia 1 | Para cada `userId` com pelo menos uma `Account` ativa, `upsert` do snapshot do mês/ano corrente com `assets`/`liabilities`/`netWorth` calculados em tempo real | FR-015 |

Diferente do Saving Plan (que também grava snapshot na criação/aporte), o
patrimônio líquido **não** é gravado a cada alteração de conta/transação —
apenas mensalmente — pois é derivado de múltiplas contas e seria
recalculado/sobrescrito a cada pequena mudança sem benefício para o gráfico
mensal (US3).

## Migration

Uma única migration Prisma (`prisma/migrations/<timestamp>_add_accounts_and_net_worth/`)
cobre:

1. `CREATE TYPE "AccountType"` e `ALTER TYPE "TransactionType" ADD VALUE 'TRANSFER'`.
2. `CREATE TABLE "accounts"` + índice `userId`.
3. `CREATE TABLE "net_worth_snapshots"` + índice `userId` + unique `(userId, month, year)`.
4. `ALTER TABLE "transactions"`:
   - `ALTER COLUMN "categoryId" DROP NOT NULL`.
   - `ADD COLUMN "accountId" TEXT`, `ADD COLUMN "toAccountId" TEXT` + FKs (`SET NULL` on delete) + índices.

Nenhum dado existente é migrado automaticamente: transações pré-existentes
ficam com `accountId = NULL`/`toAccountId = NULL` e continuam aparecendo nos
totais gerais (não em nenhum extrato de conta), conforme `spec.md` →
Assumptions.
