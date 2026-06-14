# Implementation Plan: Orçamento por Categoria (Budget)

**Branch**: `[005-budget-by-category]` | **Date**: 2026-06-13 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/005-budget-by-category/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Adicionar uma nova tela `/budget` onde o usuário define, por categoria, um
limite mensal de gasto e acompanha em tempo real o percentual utilizado
(barra de progresso em 3 estados: ok/warning/exceeded), com seções separadas
para categorias orçadas, categorias sem orçamento e um resumo geral
(orçado vs. gasto). Inclui ação "Replicar orçamento do mês anterior" e
avisos in-app (toast) quando uma transação leva uma categoria a atingir 80%
ou ultrapassar 100% do limite. Abordagem técnica: novo model `Budget` no
Prisma (1:1 por `userId/categoryId/month/year`) → `budget.repository.ts`
(CRUD + `groupBy` para gasto real, mesmo padrão de `report.repository.ts`) →
`budget.service.ts` (cálculo de progresso, upsert, replicação, validação) →
`app/api/budget/*` (overview, upsert, delete, replicate). `transaction.service.ts`
passa a chamar `budgetService.getCategoryProgress` após criar/editar uma
transação de despesa, retornando um `budgetAlert` opcional consumido pelo
`transaction-form.tsx` para exibir o toast (Sonner). A função
`getPeriodRangeUTC` é relocada de `repositories/report.repository.ts` para
`lib/utils.ts` para reuso compartilhado.

## Technical Context

**Language/Version**: TypeScript 5 (strict mode), Next.js 15.3.2 (App Router), React 19

**Primary Dependencies**: Prisma 6.7 (`@prisma/client`), Zod, NextAuth v5 (`auth()` para sessão), shadcn/ui (`sheet`, `select`, `card`, `badge`, `dialog`), Lucide React, Sonner

**Storage**: PostgreSQL via Prisma — nova model `Budget` (migration `add_budget`), relacionada a `User` e `Category` existentes

**Testing**: Jest + `jest-mock-extended` (mock de `PrismaClient`, mesmo padrão de `services/report.service.test.ts`)

**Target Platform**: Vercel (Next.js serverless functions) + navegador (Chrome/Safari/Firefox, mobile 360px+)

**Project Type**: Web application (Next.js full-stack — App Router, route handlers + React Server/Client Components)

**Performance Goals**: API < 500ms p95 (NFR do projeto); gasto real por categoria calculado via `prisma.transaction.groupBy` (sem carregar transações em memória)

**Constraints**: `amount` validado como positivo e <= 999999.99 (FR-010); cálculo de período sempre em `America/Sao_Paulo` via `getPeriodRangeUTC`/`currentMonthYearBRT` (RN06); todas as queries filtram `userId` da sessão e `deletedAt: null` nas transações (RN01–RN02); barra de progresso com 3 estados usa exclusivamente `var(--status-income)`/`var(--status-warn)`/`var(--status-expense)`; sem novas dependências (barra de progresso construída com Tailwind, sem `@radix-ui/react-progress`)

**Scale/Scope**: 1 página (`/budget`), 4 route handlers (`GET/POST /api/budget`, `DELETE /api/budget/[id]`, `POST /api/budget/replicate`), 1 service + 1 repository novos, ~6 componentes novos em `components/budget/`, 1 entrada nova em `NAV_ITEMS` (sidebar), extensão de `transaction.service.ts`/`transaction-form.tsx` para `budgetAlert`, 1 arquivo de teste (`budget.service.test.ts`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Status | Como é atendido |
|-----------|--------|------------------|
| I. Stack Tecnológica Fixa | ✅ PASS | Next.js 15 App Router, TS strict, Tailwind v4 + CSS vars, shadcn/ui (`sheet`, `select`, `card`, `badge`, `dialog`), Lucide, Prisma 6.7, Zod, Sonner. Nenhuma dependência nova — barra de progresso construída com `<div>`s + Tailwind (sem `@radix-ui/react-progress`, ver `research.md` item 5). |
| II. Arquitetura em Camadas | ✅ PASS | `app/api/budget/*/route.ts` → `services/budget.service.ts` → `repositories/budget.repository.ts` → Prisma. Route handlers só validam (Zod) e chamam o service. `transaction.service.ts` chama `budgetService.getCategoryProgress` diretamente (service→service), sem fetch HTTP interno (ver `research.md` item 6). |
| III. Isolamento de Dados e Soft Delete | ✅ PASS | Todas as queries de `budget.repository.ts` filtram `userId` (RN01); o cálculo de gasto real filtra `deletedAt: null` nas transações (RN02). Exclusão de categoria com orçamento usa `onDelete: Cascade` na FK `Budget.category` — nenhuma `Transaction` é afetada/deletada. |
| IV. Transações Atômicas e Automação Confiável | ✅ PASS | `replicatePrevious` usa `prisma.budget.createMany({ skipDuplicates: true })` — operação em uma única tabela, não requer `$transaction()`. Nenhuma automação cron nova (RN05 não se aplica). Progresso de orçamento é sempre calculado em runtime a partir de `Transaction`, nunca persistido (RN06, mesmo princípio do Saving Plan). |
| V. Design System Liquid Glass | ✅ PASS | Cards de categoria usam `glass-card`; valores monetários via `<CurrencyDisplay />` (JetBrains Mono); barra de progresso usa `var(--status-income)` (ok), `var(--status-warn)` (80–99%) e `var(--status-expense)` (>=100%) — nunca `green-*`/`yellow-*`/`red-*`. Cor dinâmica de categoria (ícone) segue o padrão `--cat-color` já usado em `components/dashboard`. |
| VI. Segurança e Validação | ✅ PASS | Todas as rotas chamam `auth()` primeiro (401 se ausente); body/query validados com `lib/validations/budget.ts` (Zod); `userId` vem exclusivamente da sessão; `categoryId` é verificado contra o usuário autenticado no service (404 se não pertence). |
| VII. Testes Obrigatórios | ✅ PASS | `services/budget.service.test.ts` cobre: cálculo de progresso e `status` (ok/warning/exceeded), upsert (criar vs. atualizar), delete, replicação (não sobrescreve, retorna `0` quando não há orçamentos no mês anterior), `getCategoryProgress` (`null` quando sem orçamento ou `<80%`), validação de `amount`/`month`/`year`, soft delete e isolamento por `userId` — com Prisma mockado (`jest-mock-extended`). |

**Proibições Absolutas** — nenhuma violada: sem `style` inline para cores (largura da barra de progresso usa `style={{ width }}`, que é dimensão, não cor — permitido pelo Princípio V); sem `red-*`/`green-*`/`yellow-*` (usa `--status-income`/`--status-warn`/`--status-expense`); Prisma só em `repositories/`; todas as queries filtram `userId`; nenhuma `Transaction` é deletada; nenhuma dependência nova; sem lógica de negócio em route handlers; sem `any`.

Nenhuma violação — Complexity Tracking não se aplica.

**Re-check pós-Fase 1**: `data-model.md` confirma a nova model `Budget`
(`@@unique([userId, categoryId, month, year])`, `onDelete: Cascade` em
`category`) e os tipos derivados (`BudgetOverviewItem`, `NoBudgetCategoryItem`,
`BudgetSummary`, `BudgetAlert`). Os 4 contratos
(`budget-overview`, `budget-upsert`, `budget-delete`, `budget-replicate`) e a
extensão (`transactions-budget-alert`) mantêm `auth()`/Zod/`userId`/
`deletedAt: null` em todos os endpoints e usam exclusivamente os tokens
`--status-income`/`--status-warn`/`--status-expense` para os 3 estados da
barra de progresso. A relocação de `getPeriodRangeUTC` para `lib/utils.ts` é
um refatoração não-funcional (mesma assinatura/comportamento), não introduz
violação. Nenhuma violação adicional introduzida pelo design.

## Project Structure

### Documentation (this feature)

```text
specs/005-budget-by-category/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   ├── budget-overview.md
│   ├── budget-upsert.md
│   ├── budget-delete.md
│   ├── budget-replicate.md
│   └── transactions-budget-alert.md
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
prisma/
└── schema.prisma                           # + model Budget, + User.budgets / Category.budgets

app/
├── (dashboard)/
│   └── budget/
│       └── page.tsx                        # Server Component — auth + render BudgetClient
└── api/
    └── budget/
        ├── route.ts                         # GET ?month&year (overview) | POST (upsert)
        ├── [id]/route.ts                    # DELETE
        └── replicate/route.ts               # POST { month, year }

services/
├── budget.service.ts                        # getOverview, upsert, delete, replicatePrevious, getCategoryProgress
└── budget.service.test.ts                   # Jest + Prisma mock (jest-mock-extended)

repositories/
└── budget.repository.ts                     # findByPeriod, upsert, delete, createMany, getSpentByCategory (groupBy)

lib/
├── utils.ts                                  # + getPeriodRangeUTC (relocado de report.repository.ts)
└── validations/
    └── budget.ts                             # Zod: budgetUpsertSchema, budgetQuerySchema, budgetReplicateSchema

components/
├── layout/
│   └── sidebar.tsx                           # + NAV_ITEMS: { href: '/budget', label: 'Orçamento', icon: Wallet }
├── transactions/
│   └── transaction-form.tsx                  # + leitura de budgetAlert na resposta → toast.warning/toast.error
└── budget/
    ├── budget-client.tsx                     # 'use client' — estado de mês/ano, orquestra fetch e modais
    ├── period-selector.tsx                   # reaproveita padrão de components/reports/period-selector.tsx
    ├── budget-summary-cards.tsx              # resumo geral: total orçado, total gasto
    ├── budget-category-card.tsx              # card de categoria orçada: limite, gasto, % , restante, progress bar
    ├── budget-progress-bar.tsx               # barra de progresso 3 estados (Tailwind, sem Radix)
    ├── no-budget-category-list.tsx           # seção "Sem orçamento"
    ├── budget-form-sheet.tsx                 # Sheet (shadcn) — criar/editar/remover orçamento de uma categoria
    └── replicate-budget-button.tsx           # botão "Replicar orçamento do mês anterior"

types/
└── index.ts                                  # + seção "Orçamento (specs/005-budget-by-category)": BudgetOverviewItem, NoBudgetCategoryItem, BudgetSummary, BudgetOverviewResponse, BudgetStatus, BudgetUpsertInput, BudgetReplicateResult, BudgetAlert

repositories/
└── report.repository.ts                      # - getPeriodRangeUTC (relocado para lib/utils.ts)

services/
└── report.service.ts                         # import getPeriodRangeUTC de lib/utils (era de report.repository)

services/
└── transaction.service.ts                    # create/update passam a retornar { transaction, budgetAlert }
```

**Structure Decision**: Segue a estrutura fixa do projeto (Princípio II e
"Estrutura de Projeto" da constituição) — nova feature = novo par
service/repository + rota própria em `app/api/`, mais componentes isolados em
`components/budget/`. `budget-progress-bar.tsx` é o único componente
verdadeiramente novo de UI "primitiva" (não existe equivalente em
`components/ui/`), construído com Tailwind puro para evitar dependência nova
(Princípio I / Proibição 7). A relocação de `getPeriodRangeUTC` de
`repositories/report.repository.ts` para `lib/utils.ts` é o único ajuste em
arquivo existente fora da feature, motivado por ser uma função pura de
data/hora (RN06) sem dependência de Prisma, agora compartilhada por dois
repositories. `transaction.service.ts`/`transaction-form.tsx` recebem uma
extensão pontual (campo `budgetAlert`) para cumprir FR-011/FR-012 sem round-trip
HTTP adicional, conforme `research.md` item 6.

## Complexity Tracking

> Nenhuma violação da Constitution Check — seção não aplicável.
