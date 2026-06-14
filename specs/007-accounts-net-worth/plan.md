# Implementation Plan: Múltiplas Contas Financeiras e Patrimônio Líquido (Net Worth)

**Branch**: `007-accounts-net-worth` | **Date**: 2026-06-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/007-accounts-net-worth/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Adicionar uma nova tela `/accounts` onde o usuário cadastra contas financeiras
(Conta Corrente, Poupança, Cartão de Crédito, Carteira e Investimento), cada
uma exibida como um card com saldo atual, e um card especial "Patrimônio
Líquido" (ativos − passivos). O saldo de cada conta é sempre **calculado em
tempo real** como `saldo-base (Account.balance) + receitas − despesas +
transferências recebidas − transferências enviadas` daquela conta — a mesma
fórmula serve para o "saldo manual" de Investimento (o usuário edita
`balance` diretamente) e para o "saldo devedor" de Cartão de Crédito (quando
o resultado é negativo). `Transaction` ganha um novo tipo `TRANSFER` e dois
FKs opcionais (`accountId`, `toAccountId`); `categoryId` passa a ser opcional
(nulo apenas para transferências). Transferências são excluídas dos totais de
receita/despesa (que já filtram por `type IN ('INCOME','EXPENSE')`, então a
exclusão é automática). O extrato por conta reaproveita a tela
`/transactions` existente via filtro `?accountId=`. Um novo model
`NetWorthSnapshot` (1:1 por `userId/month/year`, mesmo padrão de
`SavingPlanSnapshot`) alimenta o gráfico de evolução, populado mensalmente
pela extensão do cron diário já existente (`/api/cron/fixed-expenses`).

## Technical Context

**Language/Version**: TypeScript 5 (strict mode), Next.js 15.3.2 (App Router), React 19

**Primary Dependencies**: Prisma 6.7 (`@prisma/client`), Zod, NextAuth v5 (`auth()` para sessão), shadcn/ui (`card`, `sheet`, `select`, `dialog`, `alert-dialog`, `badge`, `button`), Lucide React (`Landmark`, `PiggyBank`, `CreditCard`, `Wallet`, `TrendingUp`, `ArrowLeftRight`, `Scale`), Recharts 3.8 (gráfico de evolução, mesmo padrão de `LineChart` usado em `app/(dashboard)/saving-plans/page.tsx`)

**Storage**: PostgreSQL via Prisma — nova model `Account` + enum `AccountType`,
nova model `NetWorthSnapshot` (mesmo padrão de `SavingPlanSnapshot`), e
extensão de `Transaction`: novo valor `TRANSFER` em `TransactionType`,
`categoryId` passa a ser opcional, novos campos opcionais `accountId` e
`toAccountId` (FKs → `Account`)

**Testing**: Jest 29 + `ts-jest` + `jest-mock-extended` (setup já existente
desde `001-saving-plan-snapshots`) — `account.service.test.ts` e
`net-worth-snapshot.service.test.ts` com Prisma mockado

**Target Platform**: Vercel (funções serverless) + Vercel Cron já configurado
em `vercel.json` (`/api/cron/fixed-expenses`, diário 00:01 BRT / 03:01 UTC)

**Project Type**: Web — monolito Next.js full-stack único (sem split frontend/backend)

**Performance Goals**: API < 500ms p95 (NFR geral). Saldos de todas as contas
e o patrimônio líquido são calculados com no máximo duas queries
`groupBy(['accountId'|'toAccountId','type'])` por requisição (sem N+1 por
conta).

**Constraints**: Cálculos de "mês/ano" do snapshot mensal usam
`America/Sao_Paulo` via `currentMonthYearBRT`/`monthYearBRT` (mesmo padrão de
`saving-plan-snapshot.service.ts`); todas as queries de `Account`,
`NetWorthSnapshot` e transferências filtram `userId` da sessão (RN03);
`Transaction` nunca é deletada fisicamente (RN02); nenhuma dependência nova
(Princípio I).

**Scale/Scope**: 1 página nova (`/accounts`), 5 route handlers novos
(`/api/accounts`, `/api/accounts/[id]`, `/api/accounts/net-worth`,
`/api/accounts/net-worth/snapshots`), 2 pares repository/service novos
(`account`, `net-worth-snapshot`), 1 migration Prisma, 1 item novo no menu
lateral, extensão de `transaction-form.tsx` (tipo Transferência + seletor de
conta), extensão de `lib/validations/transaction.ts` e
`repositories/transaction.repository.ts` (filtro `accountId`), extensão do
cron existente, ~7 componentes novos em `components/accounts/`, 2 arquivos de
teste novos.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Status | Como é atendido |
|-----------|--------|------------------|
| I. Stack Tecnológica Fixa | ✅ PASS | Next.js 15 App Router, TS strict, Prisma 6.7, Zod, shadcn/ui (`card`, `sheet`, `select`, `dialog`, `alert-dialog`, `badge`), Lucide (`Landmark`, `PiggyBank`, `CreditCard`, `Wallet`, `TrendingUp`, `ArrowLeftRight`, `Scale`), Recharts (`LineChart`, mesmo componente já usado em Saving Plans). Nenhuma dependência nova. |
| II. Arquitetura em Camadas | ✅ PASS | `app/api/accounts/**/route.ts` → `services/account.service.ts` → `repositories/account.repository.ts` → Prisma. `app/api/accounts/net-worth/snapshots/route.ts` → `services/net-worth-snapshot.service.ts` → `repositories/net-worth-snapshot.repository.ts`. Route handlers só validam (Zod) e chamam o service; `transaction.service.ts` ganha validação de transferência (contas pertencem ao usuário, origem ≠ destino) mas continua sem acesso direto ao Prisma. |
| III. Isolamento de Dados e Soft Delete | ✅ PASS | Toda query de `account.repository.ts` e `net-worth-snapshot.repository.ts` filtra `userId` (RN03). `Transaction` permanece com soft delete via `deletedAt` (RN02) — cálculo de saldo de conta filtra `deletedAt: null`, igual ao padrão de `transactionRepository.getBalance`. `Account` sem transações vinculadas pode ser excluída fisicamente (não é `Transaction`, item 6 das Proibições não se aplica); com transações vinculadas, apenas `isActive = false` (FR-013). |
| IV. Transações Atômicas e Automação Confiável | ✅ PASS | Saldo de conta NUNCA é persistido/incrementado — é sempre `Account.balance` (saldo-base) + agregação `groupBy` em tempo real (RN06, mesmo princípio do Saving Plan: nada de contadores mutáveis fora de sync). Criar conta, editar conta, criar transferência e registrar snapshot mensal são operações de **uma única tabela** cada — `prisma.$transaction()` não é necessário (RN07 não se aplica a nenhuma operação desta feature). Snapshot mensal de patrimônio líquido estende o cron diário existente, mesmo padrão de `runMonthlySnapshot` do Saving Plan. |
| V. Design System Liquid Glass | ✅ PASS | Cards de conta usam `glass-card`; saldo via `<CurrencyDisplay />`/JetBrains Mono com `var(--status-income)`/`var(--status-expense)` conforme sinal. Card "Patrimônio Líquido" negativo usa `var(--status-expense)` (alerta RN01, mesmo padrão do saldo negativo no dashboard). Cor de identificação da conta (`Account.color`) segue o padrão `--cat-color` já usado para categorias (aqui `--acc-color`), nunca `style={{ color }}` direto. Ícone por tipo de conta é fixo (mapa `AccountType → Lucide icon`, sem campo `icon` extra no schema). |
| VI. Segurança e Validação | ✅ PASS | Todas as rotas `/api/accounts*` chamam `auth()` primeiro (401 se ausente); `account.service.ts` valida que toda conta referenciada (própria conta, `accountId`/`toAccountId` de uma transferência) pertence ao `userId` da sessão (404/403 caso contrário). `lib/validations/account.ts` (Zod) valida payloads de criação/edição; `lib/validations/transaction.ts` ganha validação condicional para `type: 'TRANSFER'` (accountId, toAccountId obrigatórios e diferentes; categoryId ausente). |
| VII. Testes Obrigatórios | ✅ PASS | `services/account.service.test.ts` cobre: cálculo de saldo (saldo-base + receitas/despesas/transferências), limite disponível de cartão de crédito, cálculo de patrimônio líquido (ativos − passivos, incluindo caso de cartão "positivo"), validação de transferência (mesma conta como origem/destino, conta de outro usuário), guard de exclusão (conta com transações vinculadas → erro), isolamento por `userId`. `services/net-worth-snapshot.service.test.ts` cobre upsert idempotente `[userId, month, year]` e listagem ordenada, mesmo padrão de `saving-plan-snapshot.service.test.ts`. |

**Proibições Absolutas** — nenhuma violada: sem `style` inline para cores
(cor de conta via `--acc-color`); Prisma só em `repositories/`; toda query
filtra `userId`; nenhuma `Transaction` é deletada fisicamente (transferências
usam o mesmo soft delete); nenhuma dependência nova; sem lógica de negócio em
Route Handlers; sem `any`; `Math.random()`/dados mockados não são usados —
patrimônio líquido e saldos são sempre derivados de dados reais.

Nenhuma violação — Complexity Tracking não se aplica.

### Re-check pós-Fase 1

Após `data-model.md`, `contracts/` e `quickstart.md`:

| Princípio | Status pós-design |
|-----------|--------------------|
| I–VII | ✅ Confirmados. `data-model.md` mantém `Account`/`NetWorthSnapshot` como tabelas independentes (sem novas dependências), a extensão de `Transaction` (`TRANSFER`, `accountId`, `toAccountId`, `categoryId` opcional) não introduz `$transaction()` adicional além do já existente em `transaction.service.ts`. Os 3 contratos (`accounts-crud`, `transactions-transfer`, `net-worth-snapshots`) confirmam `auth()`/Zod/`userId`/`deletedAt: null` em todos os endpoints e usam exclusivamente `var(--status-income)`/`var(--status-expense)` para sinalização de saldo positivo/negativo e patrimônio líquido negativo (RN01). A reutilização de `/transactions?accountId=` (em vez de uma página de extrato dedicada) é uma decisão de design registrada em `research.md`, não introduz rotas ou camadas extras. Nenhuma violação adicional introduzida pelo design. |

## Project Structure

### Documentation (this feature)

```text
specs/007-accounts-net-worth/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   ├── accounts-crud.md
│   ├── transactions-transfer.md
│   └── net-worth-snapshots.md
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
prisma/
├── schema.prisma                                  # + model Account, + enum AccountType, + model NetWorthSnapshot,
│                                                   #   + TransactionType.TRANSFER, + Transaction.accountId/toAccountId,
│                                                   #   ~ Transaction.categoryId (agora opcional)
└── migrations/
    └── <timestamp>_add_accounts_and_net_worth/    # NOVO

repositories/
├── account.repository.ts                          # NOVO — CRUD + cálculo de saldos em lote + net worth
├── net-worth-snapshot.repository.ts               # NOVO — findHistory, upsertForMonth, findUsersWithAccounts
└── transaction.repository.ts                      # MODIFICADO — findAllByUser aceita filtro accountId
                                                    #   (inclui accountId OU toAccountId para mostrar transferências)

services/
├── account.service.ts                             # NOVO — list (com saldos + net worth), create, update,
│                                                   #   delete/deactivate, getById
├── account.service.test.ts                        # NOVO
├── net-worth-snapshot.service.ts                  # NOVO — upsertCurrentMonth, listHistory, runMonthlySnapshot
├── net-worth-snapshot.service.test.ts             # NOVO
└── transaction.service.ts                         # MODIFICADO — valida transferência (contas do usuário,
                                                    #   origem ≠ destino), categoryId opcional para TRANSFER

lib/validations/
├── account.ts                                     # NOVO — accountSchema (create), accountUpdateSchema
└── transaction.ts                                 # MODIFICADO — type inclui 'TRANSFER'; accountId/toAccountId
                                                    #   opcionais com refine() condicional; categoryId opcional
                                                    #   quando type === 'TRANSFER'; transactionFiltersSchema +
                                                    #   accountId opcional

app/api/
└── accounts/
    ├── route.ts                                   # NOVO — GET (lista de contas com saldo + resumo de
    │                                              #   patrimônio líquido), POST (criar conta)
    ├── [id]/
    │   └── route.ts                               # NOVO — PATCH (editar / desativar), DELETE (excluir se
    │                                              #   sem transações vinculadas — FR-013)
    └── net-worth/
        └── snapshots/
            └── route.ts                           # NOVO — GET (histórico de snapshots do usuário)

app/api/cron/fixed-expenses/
└── route.ts                                       # MODIFICADO — no dia 1 BRT, também chama
                                                    #   netWorthSnapshotService.runMonthlySnapshot()

app/(dashboard)/
├── accounts/
│   └── page.tsx                                   # NOVO — Server Component, auth + render AccountsClient
└── transactions/
    └── page.tsx                                   # MODIFICADO — lê ?accountId= da query string, exibe
                                                    #   indicador "Filtrando por conta: X" com botão de limpar

components/
├── layout/
│   └── sidebar.tsx                                # MODIFICADO — + NAV_ITEMS: { href: '/accounts',
│                                                  #   label: 'Contas', icon: Landmark }
├── accounts/
│   ├── accounts-client.tsx                        # NOVO — 'use client', orquestra fetch, grid, modais
│   ├── account-card.tsx                           # NOVO — card de conta (nome, ícone, saldo, limite disponível)
│   ├── net-worth-card.tsx                         # NOVO — card "Patrimônio Líquido" (ativos − passivos, alerta
│                                                  #   visual se negativo — RN01)
│   ├── net-worth-chart.tsx                        # NOVO — LineChart (Recharts) com snapshots + ponto atual,
│                                                  #   estado vazio (FR-016/US3-AC2), mesmo padrão de
│                                                  #   app/(dashboard)/saving-plans/page.tsx
│   ├── account-form-sheet.tsx                     # NOVO — Sheet (shadcn) criar/editar conta (nome, tipo,
│                                                  #   saldo inicial/atual, limite de crédito, cor)
│   ├── account-icon.tsx                           # NOVO — mapa fixo AccountType → ícone Lucide
│   │                                              #   (Landmark/PiggyBank/CreditCard/Wallet/TrendingUp)
│   └── delete-account-dialog.tsx                  # NOVO — AlertDialog: exclui (sem transações) ou
│                                                  #   desativa (com transações) — FR-013
└── transactions/
    ├── transaction-form.tsx                       # MODIFICADO — toggle de 3 tipos (Despesa/Receita/
    │                                              #   Transferência); para Transferência: seletores de
    │                                              #   conta origem/destino (sem categoria); para
    │                                              #   Despesa/Receita: seletor de conta opcional (FR-002)
    └── transaction-row.tsx                        # MODIFICADO — exibe transferências com ícone/label
                                                    #   distintos ("Transferência: Conta A → Conta B")

types/
└── index.ts                                       # + AccountData, AccountType, NetWorthSummary,
                                                    #   NetWorthSnapshotData; TransactionData +
                                                    #   accountId/toAccountId/account/toAccount opcionais;
                                                    #   TransactionType passa a incluir 'TRANSFER'
```

**Structure Decision**: Monolito Next.js existente — nenhuma nova pasta de
alto nível. A feature segue o padrão já estabelecido (par
`repositories/*.repository.ts` + `services/*.service.ts` + rotas em
`app/api/`), reaproveita a tela `/transactions` para o extrato por conta (via
filtro `?accountId=`, em vez de criar uma rota `/accounts/[id]` dedicada — ver
`research.md`), e estende o cron diário já existente em vez de criar uma nova
entrada em `vercel.json`, mesmo padrão usado em
`001-saving-plan-snapshots`.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Nenhuma violação — tabela não aplicável.
