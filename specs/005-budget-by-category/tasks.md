# Tasks: Orçamento por Categoria (Budget)

**Input**: Design documents from `/specs/005-budget-by-category/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: Incluídos — testes unitários de `budget.service.ts` são exigidos
pela Constitution Principle VII (Prisma mockado via `jest-mock-extended`,
padrão de `services/report.service.test.ts`).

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

**Purpose**: Persistência (Prisma) e contratos de dados/validação
compartilhados por todas as user stories.

- [X] T001 [P] Adicionar `model Budget` (`amount`, `month`, `year`,
  `@@unique([userId, categoryId, month, year])`, `@@index([userId, month,
  year])`, `onDelete: Cascade` em `user` e `category`) e os campos
  `budgets Budget[]` em `User` e `Category` em `prisma/schema.prisma`,
  conforme `data-model.md` §1; em seguida executar `npx prisma migrate dev
  --name add_budget` e `npx prisma generate`
- [X] T002 [P] Adicionar os tipos `BudgetOverviewItem`, `NoBudgetCategoryItem`,
  `BudgetSummary`, `BudgetOverviewResponse`, `BudgetStatus`,
  `BudgetUpsertInput`, `BudgetReplicateResult` e `BudgetAlert` em
  `types/index.ts`, em nova seção `// ─── Orçamento
  (specs/005-budget-by-category) ───`, conforme `data-model.md` §2
- [X] T003 [P] Criar `lib/validations/budget.ts` com os schemas Zod
  `budgetUpsertSchema`, `budgetQuerySchema` e `budgetReplicateSchema`,
  conforme `data-model.md` §2 e `contracts/budget-overview.md`,
  `contracts/budget-upsert.md`, `contracts/budget-replicate.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Infraestrutura compartilhada que TODAS as user stories dependem
(cálculo de período, repository de orçamento, componente de barra de
progresso).

**⚠️ CRITICAL**: Nenhuma user story pode começar antes desta fase estar completa.

- [X] T004 Relocar `getPeriodRangeUTC(month, year)` de
  `repositories/report.repository.ts` para `lib/utils.ts` (mesma assinatura
  e comportamento, conforme `research.md` §3); atualizar os imports em
  `repositories/report.repository.ts` e `services/report.service.ts` para
  `@/lib/utils`
- [X] T005 [P] Criar `repositories/budget.repository.ts` com:
  `findByPeriod(userId, month, year)` (orçamentos + categoria do
  usuário/mês/ano), `getSpentByCategory(userId, month, year)`
  (`prisma.transaction.groupBy` por `categoryId`, `where: { userId,
  deletedAt: null, type: 'EXPENSE', date: { gte, lt } }`, usando
  `getPeriodRangeUTC` de T004, conforme `research.md` §2),
  `upsert(userId, categoryId, amount, month, year)` (por
  `@@unique([userId, categoryId, month, year])`), `delete(id, userId)` e
  `createMany(userId, items, { skipDuplicates: true })` (depende de T001, T004)
- [X] T006 [P] Criar `components/budget/budget-progress-bar.tsx` — barra de
  progresso com 2 `div`s (Tailwind, sem `@radix-ui/react-progress`),
  recebendo `percentage: number` e mapeando para `bg-[var(--status-income)]`
  (0–79%), `bg-[var(--status-warn)]` (80–99%) e `bg-[var(--status-expense)]`
  (>=100%), conforme `research.md` §5

**Checkpoint**: Fundação pronta — as user stories podem começar.

---

## Phase 3: User Story 1 - Definir e acompanhar orçamento mensal por categoria (Priority: P1) 🎯 MVP

**Goal**: Permitir que o usuário defina, edite e remova o limite mensal de
gasto por categoria e visualize, para o mês/ano selecionado, o limite, o
gasto real, o percentual utilizado, o valor restante/excedido e a barra de
progresso — separando categorias orçadas, categorias sem orçamento e um
resumo geral.

**Independent Test**: Acessar `/budget`, definir um valor de orçamento para
uma categoria via modal e confirmar que ela passa a exibir limite, gasto
real, percentual, valor restante e barra de progresso na seção principal,
saindo da seção "Sem orçamento"; trocar o mês/ano e confirmar que todos os
cards recalculam para o novo período (spec.md User Story 1, Acceptance
Scenarios 1-4).

### Tests for User Story 1 ⚠️

- [X] T007 [P] [US1] Escrever testes unitários de `getOverview(userId, month,
  year)` em `services/budget.service.test.ts` cobrindo: categorias com
  orçamento aparecem em `budgeted` com `spent`/`percentage`/`remaining`/
  `status` corretos (`'ok'` <80%, `'warning'` 80–99%, `'exceeded'` >=100%);
  categorias sem orçamento mas com gasto aparecem em `noBudget`;
  `summary.totalBudgeted`/`summary.totalSpent` corretos (conforme
  `research.md` §4); transações soft-deleted (`deletedAt != null`) não
  contam para `spent`; isolamento por `userId` (RN01) — Prisma mockado via
  `jest-mock-extended`, padrão de `services/report.service.test.ts`

### Implementation for User Story 1

- [X] T008 [US1] Implementar `getOverview(userId, month, year)` em
  `services/budget.service.ts` combinando `budgetRepository.findByPeriod` e
  `budgetRepository.getSpentByCategory` (T005) para montar `budgeted`,
  `noBudget` e `summary`, conforme `data-model.md` §2 e `research.md` §2/§4,
  para satisfazer os testes de T007
- [X] T009 [US1] Implementar `upsert(userId, data: BudgetUpsertInput)` e
  `delete(userId, id)` em `services/budget.service.ts`, usando
  `budgetRepository.upsert`/`delete` (T005); `upsert` valida que
  `categoryId` pertence ao usuário (RN03/Princípio VI, lançando erro
  "Categoria não encontrada" → 404)
- [X] T010 [US1] Implementar `app/api/budget/route.ts` — `GET` (overview,
  validado com `budgetQuerySchema`, conforme `contracts/budget-overview.md`)
  e `POST` (upsert, validado com `budgetUpsertSchema`, conforme
  `contracts/budget-upsert.md`); ambos com `auth()` → 401 e chamada a
  `budgetService` (depende de T003, T008, T009)
- [X] T011 [US1] Implementar `app/api/budget/[id]/route.ts` — `DELETE`
  conforme `contracts/budget-delete.md` (`auth()` → 401, `budgetService.delete`,
  404 se o orçamento não pertencer ao usuário) (depende de T009)
- [X] T012 [P] [US1] Criar `components/budget/period-selector.tsx`
  reaproveitando o padrão de `components/reports/period-selector.tsx` (dois
  `Select` shadcn — mês e ano)
- [X] T013 [P] [US1] Criar `components/budget/budget-summary-cards.tsx` —
  cards do resumo geral (`summary.totalBudgeted`, `summary.totalSpent`),
  `glass-card` + `<CurrencyDisplay />` + tokens `--status-income`/
  `--status-expense`
- [X] T014 [US1] Criar `components/budget/budget-category-card.tsx` — card
  de categoria orçada exibindo ícone/cor da categoria, limite, gasto real,
  percentual, valor restante (ou excedido) e `<BudgetProgressBar />` (T006);
  inclui ação "Editar orçamento" que abre o `budget-form-sheet.tsx` (T016)
- [X] T015 [P] [US1] Criar `components/budget/no-budget-category-list.tsx` —
  lista das categorias da seção "Sem orçamento" (nome, ícone, gasto real) com
  ação "Definir orçamento" que abre o `budget-form-sheet.tsx` (T016)
- [X] T016 [US1] Criar `components/budget/budget-form-sheet.tsx` — Sheet
  (shadcn, padrão de `components/transactions/transaction-form.tsx`) com
  campo de valor (React Hook Form + `budgetUpsertSchema` via T003),
  pré-preenchido quando a categoria já tem orçamento, com ação "Remover
  orçamento" (chama `DELETE /api/budget/[id]`) quando aplicável; ao salvar,
  chama `POST /api/budget`
- [X] T017 [US1] Criar `components/budget/budget-client.tsx` — `'use client'`,
  estado de mês/ano (default: mês/ano atuais via `currentMonthYearBRT`),
  `fetch` de `GET /api/budget?month&year`, loading skeleton e estado vazio,
  renderizando T012-T016 (depende de T010, T012-T016)
- [X] T018 [US1] Criar `app/(dashboard)/budget/page.tsx` — Server Component
  com `auth()` (redireciona se sem sessão) renderizando `<BudgetClient />`
  (depende de T017)
- [X] T019 [P] [US1] Adicionar entrada `{ href: '/budget', label:
  'Orçamento', icon: Wallet }` em `NAV_ITEMS` em
  `components/layout/sidebar.tsx`

**Checkpoint**: User Story 1 funcional e testável de forma independente —
tela `/budget` com definição, edição, remoção e visualização de orçamentos
por categoria.

---

## Phase 4: User Story 2 - Alertas visuais de limite de orçamento (Priority: P2)

**Goal**: Exibir um aviso (80%) ou alerta (100%+) ao registrar/editar uma
transação de despesa que leve o gasto acumulado de uma categoria a atingir
ou ultrapassar o orçamento definido para o mês correspondente — sem precisar
acessar a tela `/budget`.

**Independent Test**: Criar/editar uma transação de despesa em uma categoria
com orçamento definido e confirmar que aparece um aviso ao atingir 80% e um
alerta ao ultrapassar 100% do limite; em categoria sem orçamento, nenhum
aviso aparece (spec.md User Story 2, Acceptance Scenarios 1-3).

### Tests for User Story 2 ⚠️

- [X] T020 [P] [US2] Escrever testes unitários de
  `getCategoryProgress(userId, categoryId, month, year)` em
  `services/budget.service.test.ts` cobrindo: retorna `null` quando não há
  orçamento definido para a categoria/mês; retorna `null` quando
  `percentage < 80`; retorna `{ categoryId, categoryName, amount, spent,
  percentage, status }` com `status: 'warning'` (80–99%) ou `'exceeded'`
  (>=100%) — Prisma mockado

### Implementation for User Story 2

- [X] T021 [US2] Implementar `getCategoryProgress(userId, categoryId, month,
  year)` em `services/budget.service.ts`, reaproveitando
  `budgetRepository.findByPeriod`/`getSpentByCategory` (T005) para uma única
  categoria, para satisfazer os testes de T020
- [X] T022 [US2] Em `services/transaction.service.ts`, `create` e `update`
  passam a retornar `{ transaction, budgetAlert }`: após persistir, quando
  `data.type === 'EXPENSE'`, calcula `{ month, year } =
  currentMonthYearBRT(new Date(transaction.date))` e chama
  `budgetService.getCategoryProgress(userId, transaction.categoryId, month,
  year)` (T021); `budgetAlert` é `null` quando o retorno for `null` ou
  `type !== 'EXPENSE'`, conforme `research.md` §6
- [X] T023 [US2] Atualizar `app/api/transactions/route.ts` (`POST`) e
  `app/api/transactions/[id]/route.ts` (`PATCH`) para incluir o campo
  `budgetAlert` na resposta (`{ data: transaction, budgetAlert }`), conforme
  `contracts/transactions-budget-alert.md` (depende de T022)
- [X] T024 [US2] Atualizar `components/transactions/transaction-form.tsx`
  para, após `POST`/`PATCH` em `/api/transactions`, ler `budgetAlert` da
  resposta e exibir `toast.warning(...)` (status `'warning'`) ou
  `toast.error(...)` (status `'exceeded'`) via Sonner, com a mensagem
  incluindo `categoryName` e `percentage`, conforme
  `contracts/transactions-budget-alert.md` (depende de T023)

**Checkpoint**: User Stories 1 e 2 funcionais de forma independente — avisos
de orçamento aparecem ao lançar transações, mesmo sem acessar `/budget`.

---

## Phase 5: User Story 3 - Replicar orçamento do mês anterior (Priority: P3)

**Goal**: Permitir copiar, em uma única ação, todos os orçamentos do mês
imediatamente anterior para o mês/ano selecionado, sem sobrescrever
orçamentos já existentes no mês de destino.

**Independent Test**: Definir orçamentos em um mês, navegar para o mês
seguinte (sem orçamentos), acionar "Replicar orçamento do mês anterior" e
confirmar que os valores do mês anterior aparecem no mês atual, sem
sobrescrever orçamentos já definidos manualmente (spec.md User Story 3,
Acceptance Scenarios 1-3).

### Tests for User Story 3 ⚠️

- [X] T025 [P] [US3] Escrever testes unitários de
  `replicatePrevious(userId, month, year)` em
  `services/budget.service.test.ts` cobrindo: cria orçamentos apenas para
  categorias do mês anterior sem orçamento no mês de destino; não
  sobrescreve orçamentos já existentes no mês de destino; retorna `{
  replicated: 0 }` quando o mês anterior não possui orçamentos ou quando
  todas as categorias já estão orçadas no destino; retorna `{ replicated: N
  }` com a quantidade criada — Prisma mockado

### Implementation for User Story 3

- [X] T026 [US3] Implementar `replicatePrevious(userId, month, year)` em
  `services/budget.service.ts` usando `getPreviousMonthYear` (de
  `lib/utils.ts`) para obter o mês de origem,
  `budgetRepository.findByPeriod` para origem e destino, e
  `budgetRepository.createMany` (T005) apenas para `categoryId`s ainda não
  orçados no destino, conforme `research.md` §7, para satisfazer os testes
  de T025
- [X] T027 [US3] Implementar `app/api/budget/replicate/route.ts` — `POST`
  conforme `contracts/budget-replicate.md` (`auth()` → 401, validação com
  `budgetReplicateSchema`, chamada a `budgetService.replicatePrevious`)
  (depende de T003, T026)
- [X] T028 [P] [US3] Criar `components/budget/replicate-budget-button.tsx` —
  botão "Replicar orçamento do mês anterior" que chama `POST
  /api/budget/replicate` com o mês/ano selecionado e exibe `toast.success`
  com a quantidade replicada (ou mensagem "nenhum orçamento para replicar"
  quando `replicated === 0`)
- [X] T029 [US3] Integrar `replicate-budget-button.tsx` (T028) em
  `components/budget/budget-client.tsx`, recarregando a visão geral
  (`GET /api/budget`) após a resposta (depende de T017, T028)

**Checkpoint**: Todas as user stories funcionais de forma independente.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validação final cobrindo todas as user stories.

- [X] T030 [P] Executar os cenários de validação do `quickstart.md`
  ponta a ponta para as 3 user stories (incluindo isolamento/segurança §6)
- [X] T031 [P] Verificar responsividade de `/budget` em 360px, 768px e
  1024px conforme `docs/design-system.md`
- [X] T032 Executar `pnpm lint`, `tsc --noEmit` e `pnpm test
  services/budget.service.test.ts`, confirmando a cobertura de
  cálculo de progresso, upsert/delete, replicação e isolamento por `userId`
  exigida pela Constitution Principle VII

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sem dependências — pode começar imediatamente
- **Foundational (Phase 2)**: Depende de Setup — BLOQUEIA todas as user stories
- **User Stories (Phase 3-5)**: Todas dependem da conclusão da Fase 2
  - Podem ser feitas em paralelo (se houver capacidade) ou em ordem de
    prioridade (P1 → P2 → P3)
- **Polish (Phase 6)**: Depende da conclusão das user stories desejadas

### User Story Dependencies

- **User Story 1 (P1)**: Após Foundational — sem dependência de outras stories
- **User Story 2 (P2)**: Após Foundational — usa `getCategoryProgress` (T021,
  baseado no mesmo repository de T005) e estende
  `transaction.service.ts`/`transaction-form.tsx`; testável de forma
  independente sem acessar `/budget`
- **User Story 3 (P3)**: Após Foundational — estende `budget.service.ts`
  (T005/T008) e `budget-client.tsx` (T017) da User Story 1; testável de
  forma independente via `POST /api/budget/replicate`

### Within Each User Story

- Testes (quando presentes) escritos e falhando ANTES da implementação
- Repository → Service → Route → Componentes → Integração em `budget-client.tsx`
- Story completa antes de avançar para a próxima prioridade

### Parallel Opportunities

- T001-T003 (Setup) podem ser feitos em paralelo (arquivos diferentes)
- T005 e T006 (Foundational) podem ser feitos em paralelo após T004
- Dentro da US1, os componentes marcados `[P]` (T012, T013, T015, T019)
  podem ser feitos em paralelo entre si e com T007
- T020 (teste US2) pode ser escrito em paralelo com a definição da
  assinatura de `getCategoryProgress`
- T025 (teste US3) e T028 (componente) podem ser feitos em paralelo
- Após a Fase 2, US1-US3 podem ser desenvolvidas em paralelo por
  desenvolvedores diferentes, desde que a integração final em
  `budget-client.tsx` (T017/T029) seja sequenciada

---

## Parallel Example: User Story 1

```bash
# Teste e componentes de UI da User Story 1 em paralelo:
Task: "Escrever testes unitários de getOverview() em services/budget.service.test.ts"
Task: "Criar components/budget/period-selector.tsx"
Task: "Criar components/budget/budget-summary-cards.tsx"
Task: "Criar components/budget/no-budget-category-list.tsx"
Task: "Adicionar entrada 'Orçamento' em NAV_ITEMS em components/layout/sidebar.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Fase 1: Setup
2. Completar Fase 2: Foundational (CRÍTICO — bloqueia todas as stories)
3. Completar Fase 3: User Story 1
4. **PARAR e VALIDAR**: testar User Story 1 de forma independente em `/budget`
5. Deploy/demo se pronto

### Incremental Delivery

1. Setup + Foundational → fundação pronta
2. User Story 1 → testar independentemente → Deploy/Demo (MVP!)
3. User Story 2 → testar independentemente (avisos ao lançar transações) →
   Deploy/Demo
4. User Story 3 → testar independentemente (replicar orçamento) →
   Deploy/Demo
5. Cada story adiciona valor sem quebrar as anteriores

---

## Notes

- `[P]` = arquivos diferentes, sem dependências
- `[Story]` mapeia a tarefa à user story correspondente (rastreabilidade)
- Verificar que os testes falham antes de implementar (TDD)
- Fazer commit após cada tarefa ou grupo lógico
- Parar em cada checkpoint para validar a story de forma independente
