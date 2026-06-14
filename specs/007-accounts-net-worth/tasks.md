# Tasks: Múltiplas Contas Financeiras e Patrimônio Líquido (Net Worth)

**Input**: Design documents from `/specs/007-accounts-net-worth/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: Incluídos — `services/account.service.test.ts` e
`services/net-worth-snapshot.service.test.ts` são exigidos pela Constitution
Principle VII (Prisma mockado via `jest-mock-extended`, padrão de
`services/saving-plan-snapshot.service.test.ts`).

**Organization**: Tasks agrupadas por user story (US1–US3, prioridades
P1–P3 do spec.md) para implementação e teste independentes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode ser executado em paralelo (arquivos diferentes, sem dependências)
- **[Story]**: User story à qual a tarefa pertence (US1, US2, US3)
- Caminhos de arquivo exatos em cada descrição

## Path Conventions

Next.js App Router (single project) — `app/`, `components/`, `services/`,
`repositories/`, `lib/`, `types/`, `prisma/` na raiz do repositório, conforme
`plan.md` § Project Structure.

---

## Phase 1: Setup

**Purpose**: Schema Prisma, tipos e validações compartilhados por todas as
user stories.

- [X] T001 Em `prisma/schema.prisma`: adicionar `enum AccountType`
  (`CHECKING | SAVINGS | CREDIT_CARD | WALLET | INVESTMENT`), `model Account`
  (`id, userId, name, type, balance Decimal(12,2) default 0, creditLimit
  Decimal(12,2)?, color String?, isActive Boolean default true, createdAt,
  updatedAt`, relações `user`, `transactions Transaction[] @relation
  ("AccountTransactions")`, `transfersIn Transaction[] @relation
  ("TransferDestination")`, `@@index([userId])`, `@@map("accounts")`),
  `model NetWorthSnapshot` (`id, netWorth, assets, liabilities Decimal(12,2),
  month Int, year Int, createdAt, updatedAt, userId`, relação `user`,
  `@@unique([userId, month, year])`, `@@index([userId])`,
  `@@map("net_worth_snapshots")`); adicionar `transfersIn`/`accounts`/
  `netWorthSnapshots` em `model User`; estender `enum TransactionType` com
  `TRANSFER`; em `model Transaction`: tornar `categoryId String` →
  `String?` e `category Category` → `Category?`, adicionar `accountId
  String?` + `account Account? @relation("AccountTransactions", fields:
  [accountId], references: [id], onDelete: SetNull)`, `toAccountId String?`
  + `toAccount Account? @relation("TransferDestination", fields:
  [toAccountId], references: [id], onDelete: SetNull)`, `@@index([accountId])`,
  `@@index([toAccountId])` — conforme `data-model.md` §Account/§Transaction;
  em seguida executar `npx prisma migrate dev --name
  add_accounts_and_net_worth` e `npx prisma generate`
- [X] T002 [P] Em `types/index.ts`, em nova seção
  `// ─── Contas e Patrimônio Líquido (specs/007-accounts-net-worth) ───`,
  adicionar `AccountType` (re-exportado de `@prisma/client`), `AccountData`
  (`id, name, type, color, isActive, balance, creditLimit, availableLimit`,
  conforme `contracts/accounts-crud.md` GET response), `NetWorthSummary`
  (`assets, liabilities, netWorth`), `NetWorthSnapshotData` (`month, year,
  assets, liabilities, netWorth`, conforme
  `contracts/net-worth-snapshots.md`); estender `TransactionData` com
  `accountId?: string | null`, `toAccountId?: string | null`, `account?:
  Pick<AccountData,'id'|'name'|'type'|'color'> | null`, `toAccount?`
  idem; confirmar que `categoryId` em `TransactionData` aceita `string |
  null` e `category` é opcional (já é `?`); `TransactionType` passa a
  incluir `'TRANSFER'` automaticamente via `@prisma/client` (T001)
- [X] T003 [P] Criar `lib/validations/account.ts` com `accountSchema`
  (`name: 1-80 chars`, `type: z.nativeEnum(AccountType)`, `balance:
  z.number().default(0)`, `creditLimit: z.number().min(0).nullable()
  .optional()`, `color: hex regex opcional`) e `accountUpdateSchema =
  accountSchema.partial().extend({ isActive: z.boolean().optional() })`,
  conforme `data-model.md` §Validation rules e `contracts/accounts-crud.md`
  (POST/PATCH `/api/accounts`)
- [X] T004 [P] Em `lib/validations/transaction.ts`: estender
  `transactionSchema.type` para `z.enum(['INCOME', 'EXPENSE', 'TRANSFER'])`;
  tornar `categoryId` opcional (`z.string().optional()`); adicionar
  `accountId: z.string().optional()` e `toAccountId: z.string().optional()`;
  aplicar `.refine()` para: (a) `categoryId` obrigatório quando `type !==
  'TRANSFER'` (mensagem "Categoria obrigatória"), (b) `categoryId` deve estar
  ausente/null quando `type === 'TRANSFER'` (mensagem "Transferências não
  possuem categoria"), (c) `accountId` e `toAccountId` obrigatórios quando
  `type === 'TRANSFER'` (mensagem "Selecione a conta de origem e a conta de
  destino"), (d) `toAccountId` ausente quando `type !== 'TRANSFER'`, (e)
  `accountId !== toAccountId` quando `type === 'TRANSFER'` (mensagem "Conta
  de origem e destino devem ser diferentes" — FR-014); adicionar `accountId:
  z.string().optional()` em `transactionFiltersSchema` — conforme
  `data-model.md` §Validation rules e `contracts/transactions-transfer.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Cálculo de saldo de conta, repository/service de contas, filtro
de extrato por conta e item de menu — base usada por todas as user stories.

**⚠️ CRITICAL**: Nenhuma user story pode começar antes desta fase estar completa.

- [X] T005 Criar `repositories/account.repository.ts` com: `findAllByUser
  (userId)` (todas as contas, inclusive `isActive: false`, conforme
  `contracts/accounts-crud.md`), `findById(id, userId)`, `create(data &
  { userId })`, `update(id, userId, data)`, `delete(id, userId)`,
  `countTransactions(id, userId)` (`prisma.transaction.count({ where: { OR:
  [{ accountId: id }, { toAccountId: id }] } })`, sem filtro `deletedAt` —
  research.md §4), e `getBalancesByAccount(userId, accountIds: string[])`
  que executa dois `prisma.transaction.groupBy`: (1) `by: ['accountId',
  'type'], where: { userId, deletedAt: null, accountId: { in: accountIds } }`
  cobrindo `INCOME`/`EXPENSE`/`TRANSFER` (saída), e (2) `by: ['toAccountId'],
  where: { userId, deletedAt: null, toAccountId: { in: accountIds }, type:
  'TRANSFER' } }` (entrada), retornando um mapa `accountId →
  { income, expense, transferOut, transferIn }` — conforme fórmula de saldo
  em `data-model.md`
- [X] T006 Criar `services/account.service.ts` com: `list(userId)` — busca
  contas (T005), calcula `saldo(conta) = balance + income - expense -
  transferOut + transferIn` via `getBalancesByAccount`, calcula
  `availableLimit = creditLimit - max(0, -saldo)` apenas quando `type ===
  'CREDIT_CARD' && creditLimit != null` (senão omite/`null` — FR-004),
  retorna `{ accounts: AccountData[] }`; `getNetWorth(userId)` — reaproveita
  o cálculo de saldos das contas `isActive: true` e retorna `{ assets,
  liabilities, netWorth }` conforme fórmula de `data-model.md`
  (`ativos = Σ saldo` para `CHECKING|SAVINGS|WALLET|INVESTMENT`, `passivos =
  Σ max(0,-saldo)` para `CREDIT_CARD`) — reutilizável por
  `net-worth-snapshot.service.ts` (T027); `create(userId, data)` (T003);
  `update(userId, id, data)` — 404 "Conta não encontrada" se não pertencer
  ao usuário (RN03); `delete(userId, id)` — usa `countTransactions` (T005),
  lança erro `"Conta possui transações vinculadas. Desative-a em vez de
  excluir."` se `count > 0`, senão `repository.delete` — conforme
  `contracts/accounts-crud.md` (DELETE 409) e research.md §4
- [X] T007 [P] Criar `components/accounts/account-icon.tsx` exportando
  `ACCOUNT_TYPE_ICONS: Record<AccountType, LucideIcon>` (`CHECKING →
  Landmark`, `SAVINGS → PiggyBank`, `CREDIT_CARD → CreditCard`, `WALLET →
  Wallet`, `INVESTMENT → TrendingUp`) e um componente `<AccountIcon type=
  {...} />` que renderiza o ícone correspondente — conforme research.md §6
- [X] T008 Em `repositories/transaction.repository.ts`: adicionar
  `accountId?: string` em `TransactionFilters` (já vem de T004) e, em
  `findAllByUser`, incluir no `where` `...(accountId && { OR: [{ accountId },
  { toAccountId: accountId }] })` (research.md §5, para transferências
  aparecerem no extrato de ambas as contas); em `findAllByUser`, `findById`,
  `create` e `update`, estender o `include` para também trazer `account: {
  select: { id: true, name: true, type: true, color: true } }` e `toAccount:
  { select: { id: true, name: true, type: true, color: true } }` — conforme
  `contracts/transactions-transfer.md`
- [X] T009 [P] Em `components/layout/sidebar.tsx`, adicionar a entrada `{
  href: '/accounts', label: 'Contas', icon: Landmark }` em `NAV_ITEMS` (após
  `/dashboard`, antes de `/transactions`, refletindo a hierarquia
  "visão geral → contas → lançamentos"), importando `Landmark` de
  `lucide-react` — conforme FR-018

**Checkpoint**: Fundação pronta — as user stories podem começar.

---

## Phase 3: User Story 1 - Gerenciar contas e visualizar patrimônio líquido (Priority: P1) 🎯 MVP

**Goal**: Tela `/accounts` com CRUD completo de contas (5 tipos), saldo
calculado em tempo real por conta, card "Patrimônio Líquido"
(ativos − passivos), navegação para o extrato filtrado por conta, e
associação opcional de conta a lançamentos de receita/despesa (FR-002).

**Independent Test**: Cadastrar 2-3 contas de tipos diferentes (ex.: conta
corrente, cartão de crédito e poupança), lançar receitas/despesas associadas
a essas contas, acessar `/accounts` e confirmar que cada conta exibe o saldo
correto, o cartão de crédito exibe o limite disponível, e o card "Patrimônio
Líquido" exibe ativos − passivos corretamente (spec.md US1).

### Tests for User Story 1 ⚠️

- [X] T010 [P] [US1] Escrever testes unitários em
  `services/account.service.test.ts` (Prisma mockado via
  `jest-mock-extended`, padrão de `services/saving-plan-snapshot.service.test.ts`)
  cobrindo: `list` — conta `CHECKING` com `balance=1000` (saldo-base) +
  `income=500` + `expense=200` ⇒ saldo `1300`; `CREDIT_CARD` com
  `creditLimit=2000`, saldo calculado `-480` ⇒ `availableLimit=1520`;
  `creditLimit=null` ⇒ `availableLimit` ausente/`null`; cartão "adiantado"
  (saldo `+50`) ⇒ `availableLimit=creditLimit` (fatura `0`); `INVESTMENT`
  com `balance` atualizado manualmente via `update` ⇒ saldo recalculado
  reflete o novo `balance`; `getNetWorth` — 1 `CHECKING`(3000) + 1
  `SAVINGS`(2000) + 1 `CREDIT_CARD`(fatura 480) ⇒ `assets=5000,
  liabilities=480, netWorth=4520`; conta `isActive=false` excluída de
  `getNetWorth` mas presente em `list`; `delete` — conta com
  `countTransactions > 0` lança erro "Conta possui transações vinculadas...",
  conta sem transações chama `repository.delete`; todas as queries filtram
  `userId` (RN03) — conforme `quickstart.md` §1 e `data-model.md`

### Implementation for User Story 1

- [X] T011 [US1] Criar `app/api/accounts/route.ts` — `GET`: `auth()` → 401 se
  ausente, chama `accountService.list(userId)` e `accountService.getNetWorth
  (userId)`, retorna `{ data: { accounts, netWorth } }` (T006);
  `POST`: valida body com `accountSchema` (T003, 400 se inválido), chama
  `accountService.create`, retorna `{ data }` com `201` — conforme
  `contracts/accounts-crud.md`
- [X] T012 [US1] Criar `app/api/accounts/[id]/route.ts` — `PATCH`: `auth()` →
  401, valida body com `accountUpdateSchema` (T003, 400 se inválido), chama
  `accountService.update(userId, id, data)`, 404 se "Conta não encontrada";
  `DELETE`: `auth()` → 401, chama `accountService.delete(userId, id)`, 404 se
  não encontrada, `409 { error: "Conta possui transações vinculadas.
  Desative-a em vez de excluir." }` se houver transações vinculadas — conforme
  `contracts/accounts-crud.md` (depende de T006)
- [X] T013 [P] [US1] Criar `components/accounts/account-card.tsx` —
  `glass-card` exibindo `<AccountIcon type={account.type} />` (T007), nome,
  badge do tipo, saldo via `<CurrencyDisplay />`/`font-[var(--font-mono)]`
  com `var(--status-income)`/`var(--status-expense)` conforme sinal, e,
  para `CREDIT_CARD` com `creditLimit != null`, "Limite disponível:
  {availableLimit}" (FR-004); usa `account.color` via `style={{ '--acc-color':
  account.color }}` + classe Tailwind (nunca `style` direto na cor — Princípio
  V); clique no card chama `onClick` (navegação para extrato — T017); inclui
  ações "Editar" e "Excluir/Desativar"
- [X] T014 [P] [US1] Criar `components/accounts/net-worth-card.tsx` —
  `glass-card` especial exibindo "Patrimônio Líquido" com `netWorth`,
  decomposição em "Ativos" e "Passivos"; quando `netWorth < 0`, aplica o
  tratamento visual de alerta `var(--status-expense)` (RN01/FR-008)
- [X] T015 [US1] Criar `components/accounts/account-form-sheet.tsx` — Sheet
  (shadcn, padrão de `components/transactions/transaction-form.tsx`) com
  campos: nome, tipo (`<Select>` com os 5 `AccountType`, ícone via T007),
  saldo inicial/atual (rótulo "Saldo inicial" na criação, "Saldo atual"
  quando `type === 'INVESTMENT'` em edição — FR-005), limite de crédito
  (exibido apenas quando `type === 'CREDIT_CARD'`), seletor de cor
  (`COLOR_OPTIONS`, padrão de `app/(dashboard)/saving-plans/page.tsx`);
  valida com `accountSchema`/`accountUpdateSchema` (T003) via fetch
  `POST`/`PATCH /api/accounts(/[id])` (T011/T012)
- [X] T016 [P] [US1] Criar `components/accounts/delete-account-dialog.tsx` —
  `AlertDialog` (shadcn, padrão de `app/(dashboard)/saving-plans/page.tsx`):
  chama `DELETE /api/accounts/[id]`; se a resposta for `409`, exibe a
  mensagem do erro e oferece um botão alternativo "Desativar conta" que chama
  `PATCH /api/accounts/[id] { isActive: false }` (FR-013)
- [X] T017 [US1] Criar `components/accounts/accounts-client.tsx` —
  `'use client'`: busca `GET /api/accounts` (`{ accounts, netWorth }`),
  renderiza `<NetWorthCard />` (T014) + grid de `<AccountCard />` (T013)
  apenas para `isActive: true` (FR-006/FR-019), botão "Adicionar conta" que
  abre `<AccountFormSheet />` (T015) em modo criação, estado de edição que
  abre o mesmo Sheet, `<DeleteAccountDialog />` (T016); clique em um
  `AccountCard` navega via `useRouter().push(`/transactions?accountId=
  ${account.id}`)` (FR-009/US1-AC4); recarrega a lista após
  criar/editar/excluir/desativar
- [X] T018 [US1] Criar `app/(dashboard)/accounts/page.tsx` — Server
  Component: `auth()` → `redirect('/login')` se ausente, renderiza
  `<AccountsClient />` (T017) dentro de `<Suspense>` com fallback
  `Loader2` — mesmo padrão de `app/(dashboard)/budget/page.tsx`
- [X] T019 [US1] Em `components/transactions/transaction-form.tsx`: buscar
  `GET /api/accounts` (`useEffect`, mesmo padrão do `fetch('/api/categories')`
  já existente) e armazenar em `accounts: AccountData[]`; para `type ===
  'INCOME' | 'EXPENSE'`, adicionar um `<select>` opcional "Conta (opcional)"
  com `form.accountId` (FR-002), populado com `accounts` e exibindo
  `<AccountIcon />` (T007); incluir `accountId` no payload de
  `POST`/`PATCH /api/transactions` apenas quando preenchido; ao editar uma
  transação existente, pré-preencher `form.accountId` com
  `transaction.accountId ?? ''`
- [X] T020 [US1] Em `app/(dashboard)/transactions/page.tsx`: ler
  `accountId` de `useSearchParams()`; buscar `GET /api/accounts` (`useEffect`)
  para resolver `accounts.find(a => a.id === accountId)?.name`; incluir
  `accountId` nos `params` de `GET /api/transactions` (T008) quando presente;
  exibir um chip "Filtrando por conta: {nome}" com botão para limpar (
  `router.push('/transactions')`), no mesmo padrão visual dos
  `activeChips` existentes — conforme research.md §5 (FR-009)

**Checkpoint**: Neste ponto, a User Story 1 deve estar totalmente funcional e
testável de forma independente — CRUD de contas, saldos em tempo real, card
de patrimônio líquido e extrato por conta.

---

## Phase 4: User Story 2 - Transferir valores entre contas (Priority: P2)

**Goal**: Novo tipo de lançamento "Transferência" entre duas contas do
usuário, debitando a origem e creditando o destino, sem impactar os totais
de receita/despesa do dashboard, e visível no extrato de ambas as contas.

**Independent Test**: Criar uma transação do tipo "Transferência" entre duas
contas existentes e confirmar que (a) o saldo da conta de origem diminui pelo
valor transferido, (b) o saldo da conta de destino aumenta pelo mesmo valor,
e (c) os totais de receitas/despesas do dashboard permanecem inalterados
(spec.md US2).

### Tests for User Story 2 ⚠️

- [X] T021 [P] [US2] Estender `services/account.service.test.ts` (T010) com
  cenários de transferência: `TRANSFER` de `acc_1` (origem) para `acc_2`
  (destino) com `amount=500` ⇒ saldo de `acc_1` calculado por `list` diminui
  `500` (via `transferOut`) e saldo de `acc_2` aumenta `500` (via
  `transferIn`); `getNetWorth` não muda com a transferência (FR-012, valor
  neutro entre as duas contas se ambas forem ativos) — conforme
  `quickstart.md` §1 e `data-model.md` §Fórmula de saldo

### Implementation for User Story 2

- [X] T022 [US2] Em `services/account.service.ts` (T006), adicionar
  `assertAccountsBelongToUser(userId, accountIds: string[])` — busca as
  contas via `repository.findById`/`findAllByUser` e lança erro "Conta não
  encontrada" (404) se algum `id` não pertencer ao `userId` — usado por T023
  para validar `accountId`/`toAccountId` de uma `TRANSFER` (RN03,
  `contracts/transactions-transfer.md`)
- [X] T023 [US2] Em `services/transaction.service.ts`: em `create`/`update`,
  quando `data.type === 'TRANSFER'`, chamar
  `accountService.assertAccountsBelongToUser(userId, [data.accountId,
  data.toAccountId])` (T022) antes de persistir, garantir `categoryId: null`
  (não aplicar o fallback "Outros" do RN04 — esse fallback só vale para
  `INCOME`/`EXPENSE`); `getBudgetAlert` já retorna `null` para `type !==
  'EXPENSE'`, então `TRANSFER` automaticamente não gera alerta de orçamento
  (FR-012, sem mudança adicional) — conforme `contracts/transactions-transfer.md`
- [X] T024 [US2] Em `components/transactions/transaction-form.tsx` (T019):
  trocar o toggle de 2 para 3 opções (`EXPENSE | INCOME | TRANSFER`,
  "Despesa / Receita / Transferência", ícone `ArrowLeftRight` para
  Transferência); quando `type === 'TRANSFER'`: ocultar o campo de categoria,
  exibir dois `<select>` "Conta de origem" (`accountId`) e "Conta de destino"
  (`toAccountId`), ambos obrigatórios e populados com `accounts` (T019);
  validação client-side adicional: `accountId !== toAccountId` (mensagem
  "Conta de origem e destino devem ser diferentes" — FR-014, espelhando o
  `.refine()` de T004); ao submeter `TRANSFER`, omitir `categoryId` do
  payload
- [X] T025 [US2] Em `components/transactions/transaction-row.tsx`: quando
  `transaction.type === 'TRANSFER'`, renderizar com ícone `ArrowLeftRight` e
  label "Transferência: {account?.name} → {toAccount?.name}" (cor neutra,
  `var(--status-info)`, sem `+`/`-` de receita/despesa); no extrato filtrado
  por `?accountId=` (T020), quando a conta atual for o destino (`toAccountId
  === accountId` da página), exibir o label invertido "{toAccount?.name} ←
  {account?.name}" — conforme `contracts/transactions-transfer.md` e US2-AC4

**Checkpoint**: Neste ponto, as User Stories 1 E 2 devem funcionar de forma
independente — transferências debitam/creditam contas corretamente sem
afetar receitas/despesas totais.

---

## Phase 5: User Story 3 - Acompanhar evolução histórica do patrimônio líquido (Priority: P3)

**Goal**: Gráfico de evolução mensal do patrimônio líquido em `/accounts`,
alimentado por snapshots mensais (`NetWorthSnapshot`) gerados pelo cron
diário existente.

**Independent Test**: Garantir snapshots mensais de patrimônio líquido para
pelo menos dois meses diferentes e confirmar que `/accounts` exibe um
gráfico de linha com a evolução entre esses meses, em ordem cronológica
(spec.md US3).

### Tests for User Story 3 ⚠️

- [X] T026 [P] [US3] Escrever `services/net-worth-snapshot.service.test.ts`
  (Prisma mockado, padrão de
  `services/saving-plan-snapshot.service.test.ts`) cobrindo:
  `upsertCurrentMonth`/`upsertForMonth` — cria quando não existe, atualiza
  `assets`/`liabilities`/`netWorth` quando já existe `[userId, month, year]`;
  `runMonthlySnapshot` — processa todos os `userId` com pelo menos uma
  `Account { isActive: true }`, usuários sem conta ativa não geram snapshot;
  `listHistory` — retorna ordenado por `year` ASC, `month` ASC, filtrado por
  `userId` — conforme `quickstart.md` §1 e `data-model.md` §NetWorthSnapshot

### Implementation for User Story 3

- [X] T027 [P] [US3] Criar `repositories/net-worth-snapshot.repository.ts`
  com: `findHistory(userId)` (`prisma.netWorthSnapshot.findMany({ where: {
  userId }, orderBy: [{ year: 'asc' }, { month: 'asc' }] })`),
  `upsertForMonth(userId, month, year, { assets, liabilities, netWorth })`
  (`prisma.netWorthSnapshot.upsert` por `userId_month_year`), e
  `findUserIdsWithActiveAccounts()` (`prisma.account.findMany({ where: {
  isActive: true }, distinct: ['userId'], select: { userId: true } })`) —
  mesmo padrão de `repositories/saving-plan-snapshot.repository.ts`
- [X] T028 [US3] Criar `services/net-worth-snapshot.service.ts` com:
  `monthYearBRT(now)` (reaproveitar/replicar a função de
  `services/saving-plan-snapshot.service.ts`), `listHistory(userId)` →
  `NetWorthSnapshotData[]` (T002, via T027), `upsertCurrentMonth(userId, now
  = new Date())` — chama `accountService.getNetWorth(userId)` (T006) e
  `repository.upsertForMonth` (T027), `runMonthlySnapshot(now = new Date())`
  — itera `findUserIdsWithActiveAccounts()` (T027), chama
  `upsertCurrentMonth` para cada `userId`, retorna `{ processed, errors,
  total }` — mesmo padrão de `savingPlanSnapshotService.runMonthlySnapshot`
  (research.md §7)
- [X] T029 [US3] Criar `app/api/accounts/net-worth/snapshots/route.ts` —
  `GET`: `auth()` → 401 se ausente, chama
  `netWorthSnapshotService.listHistory(userId)` (T028), retorna `{ data:
  [...] }` (array vazio se não houver snapshots) — conforme
  `contracts/net-worth-snapshots.md`
- [X] T030 [US3] Em `app/api/cron/fixed-expenses/route.ts`, no bloco `if (day
  === 1)` (já existente para `savingPlanSnapshotService`), adicionar a
  chamada `await netWorthSnapshotService.runMonthlySnapshot(now)`, logar
  `processed`/`total`/`errors` no mesmo formato das outras chamadas, e incluir
  o resultado em `data.netWorthSnapshots` da resposta — conforme
  `contracts/net-worth-snapshots.md` (depende de T028)
- [X] T031 [P] [US3] Criar `components/accounts/net-worth-chart.tsx` —
  busca `GET /api/accounts/net-worth/snapshots` (T029), monta os pontos do
  gráfico combinando o histórico (`NetWorthSnapshotData[]`, label
  `MMM/AA` via `monthLabelBRT`) com um ponto "Atual" calculado a partir de
  `netWorth` em tempo real (já recebido via prop de `AccountsClient`/T017) —
  mesmo padrão de `buildChartData`/`LineChart` em
  `app/(dashboard)/saving-plans/page.tsx`; quando o histórico tiver menos de
  2 pontos, exibe estado vazio/placeholder informando que o histórico será
  construído nos próximos meses (FR-016/US3-AC2)
- [X] T032 [US3] Em `components/accounts/accounts-client.tsx` (T017),
  renderizar `<NetWorthChart netWorth={netWorth.netWorth} />` (T031) abaixo
  do `<NetWorthCard />` (T014)

**Checkpoint**: Todas as user stories devem estar funcionais de forma
independente — CRUD de contas, transferências e gráfico de evolução do
patrimônio líquido.

---

## Final Phase: Polish & Cross-Cutting Concerns

- [X] T033 Executar a validação completa de `quickstart.md`: `pnpm test
  services/account.service.test.ts services/net-worth-snapshot.service.test.ts`
  (todos os cenários de T010/T021/T026 passando), `pnpm dev` e percorrer os
  roteiros manuais de `quickstart.md` §3–§7 (CRUD de contas + patrimônio
  líquido, transferências, gráfico de evolução, compatibilidade com
  transações legadas sem `accountId`, isolamento por `userId`)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sem dependências — pode começar imediatamente.
  T001 (migration) deve ser concluída antes de qualquer task que use os novos
  tipos/campos do Prisma Client (T002, T005, T008, T0XX em geral).
- **Foundational (Phase 2)**: Depende da conclusão do Setup — BLOQUEIA todas
  as user stories.
- **User Stories (Phase 3+)**: Todas dependem da conclusão da Foundational.
  - US1 (P1) pode começar imediatamente após a Foundational.
  - US2 (P2) depende de US1 apenas porque reutiliza o seletor de contas
    introduzido em `transaction-form.tsx` (T019); a lógica de saldo (T005/
    T006) já cobre `TRANSFER` desde a Foundational.
  - US3 (P3) depende de `accountService.getNetWorth` (T006, Foundational) e
    de `accounts-client.tsx` (T017, US1) para integrar o gráfico — mas o
    repository/service/rota de snapshot (T026-T030) podem ser desenvolvidos
    em paralelo com US1/US2.
- **Polish (Final Phase)**: Depende de todas as user stories desejadas
  estarem completas.

### User Story Dependencies

- **User Story 1 (P1)**: Sem dependências de outras stories.
- **User Story 2 (P2)**: Estende `transaction-form.tsx`/`transaction-row.tsx`
  de US1 (T019/T020), mas a validação de saldo com `TRANSFER` já está pronta
  desde a Foundational (T005/T006) — testável de forma independente assim
  que US1 estiver completa.
- **User Story 3 (P3)**: Integra-se ao card/grid de US1 (T017/T032), mas o
  backend de snapshots (T026-T030) é independente.

### Within Each User Story

- Tests (T010, T021, T026) escritos e FALHANDO antes da implementação
  correspondente.
- Repository → Service → Route Handler → Componentes → Página.
- US1: T011-T012 (rotas) antes de T017 (client); T013-T016 (componentes de
  UI) podem ser feitos em paralelo entre si e com T011-T012.

### Parallel Opportunities

- Setup: T002, T003, T004 em paralelo (após T001).
- Foundational: T007 e T009 em paralelo com T005/T006/T008.
- US1: T013, T014, T016 em paralelo (componentes independentes); T010 em
  paralelo com a implementação (TDD).
- US2: T021 em paralelo com a implementação.
- US3: T026, T027, T031 em paralelo entre si.

---

## Parallel Example: User Story 1

```bash
# Em paralelo, após T011/T012 (rotas prontas):
Task: "Criar components/accounts/account-card.tsx (T013)"
Task: "Criar components/accounts/net-worth-card.tsx (T014)"
Task: "Criar components/accounts/delete-account-dialog.tsx (T016)"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Completar Phase 1: Setup (schema, migration, tipos, validações).
2. Completar Phase 2: Foundational (repository/service de contas, filtro de
   extrato por conta, item de menu).
3. Completar Phase 3: User Story 1 (CRUD de contas + patrimônio líquido +
   extrato por conta + seletor de conta opcional em lançamentos).
4. **PARAR e VALIDAR**: testar US1 isoladamente (`quickstart.md` §3).
5. Deploy/demo se pronto.

### Incremental Delivery

1. Setup + Foundational → base pronta.
2. US1 → testar isoladamente → Deploy/Demo (MVP!).
3. US2 (transferências) → testar isoladamente → Deploy/Demo.
4. US3 (gráfico de evolução) → testar isoladamente → Deploy/Demo.

---

## Notes

- [P] tasks = arquivos diferentes, sem dependências.
- [Story] label mapeia a task para a user story correspondente.
- Cada user story deve ser completável e testável de forma independente.
- Verificar que os testes falham antes de implementar (T010, T021, T026).
- Parar em cada checkpoint para validar a story isoladamente.
