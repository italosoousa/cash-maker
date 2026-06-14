# Implementation Plan: Módulo de Relatórios — Relatório Mensal e Exportação CSV

**Branch**: `[004-monthly-reports-export]` | **Date**: 2026-06-13 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-monthly-reports-export/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Substituir o placeholder de `/reports` por um dashboard real de relatórios:
cards de resumo (receitas, despesas, saldo, taxa de economia) para um
mês/ano selecionável, tabela de gastos por categoria, top 5 maiores despesas,
gráfico de barras (receitas vs. despesas dos últimos 6 meses), gráfico de
linha (evolução do saldo), exportação CSV (UTF-8 com BOM) do período e
comparativo opcional com o mês anterior. Abordagem técnica: nova camada
`report.repository.ts` (agregações Prisma `groupBy`/`findMany` filtradas por
`userId`, `deletedAt: null` e intervalo de datas em `America/Sao_Paulo`) →
`report.service.ts` (cálculos de taxa de economia, comparativo e montagem das
linhas de CSV) → três route handlers em `app/api/reports/`. No frontend, uma
página server component em `app/(dashboard)/reports/page.tsx` renderiza um
client component que gerencia o estado de período/comparação, reutilizando
`shadcn/ui` (`select`, `table`) e Recharts (Bar + novo Line chart) seguindo os
tokens do Design System Liquid Glass.

## Technical Context

**Language/Version**: TypeScript 5 (strict mode), Next.js 15.3.2 (App Router), React 19

**Primary Dependencies**: Prisma 6.7 (`@prisma/client`), Zod, Recharts 3.8, NextAuth v5 (`auth()` para sessão), shadcn/ui (`select`, `table`, `card`, `badge`), Lucide React

**Storage**: PostgreSQL via Prisma — reutiliza os models existentes `Transaction` e `Category` (nenhuma migration nova)

**Testing**: Jest + `jest-mock-extended` (mock de `PrismaClient`, mesmo padrão de `services/saving-plan-snapshot.service.test.ts`)

**Target Platform**: Vercel (Next.js serverless functions) + navegador (Chrome/Safari/Firefox, mobile 360px+)

**Project Type**: Web application (Next.js full-stack — App Router, route handlers + React Server/Client Components)

**Performance Goals**: API < 500ms p95 (NFR do projeto); cálculos de agregação resolvidos com `prisma.groupBy`/`aggregate` (sem carregar todas as transações em memória, exceto na exportação CSV, que é inerentemente uma listagem completa do período)

**Constraints**: CSV gerado com BOM UTF-8 (`﻿`) e `Content-Disposition: attachment`; download iniciado sem nova aba; datas calculadas em `America/Sao_Paulo` (RN06); todas as queries filtram `userId` da sessão e `deletedAt: null` (RN01–RN02); sem novas dependências (CSV gerado manualmente em `lib/csv.ts`, sem biblioteca externa)

**Scale/Scope**: 1 página (`/reports`), 3 route handlers (`monthly`, `trend`, `export`), 1 service + 1 repository novos, ~6 componentes novos em `components/reports/`, 1 arquivo de teste (`report.service.test.ts`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Status | Como é atendido |
|-----------|--------|------------------|
| I. Stack Tecnológica Fixa | ✅ PASS | Next.js 15 App Router, TS strict, Tailwind v4 + CSS vars, shadcn/ui (`select`, `table`, `card`, `badge`), Lucide, Recharts 3.8, Prisma 6.7, Zod, `fetch` nativo. Nenhuma dependência nova — CSV é gerado manualmente em `lib/csv.ts`. |
| II. Arquitetura em Camadas | ✅ PASS | `app/api/reports/*/route.ts` → `services/report.service.ts` → `repositories/report.repository.ts` → Prisma. Route handlers só validam (Zod) e chamam o service. |
| III. Isolamento de Dados e Soft Delete | ✅ PASS | Todas as queries do `report.repository.ts` filtram `userId` (RN01) e `deletedAt: null` (RN02). Nenhuma exclusão é feita por esta feature. |
| IV. Transações Atômicas e Automação Confiável | ✅ PASS (N/A para `$transaction`) | Feature é somente leitura — nenhuma escrita multi-tabela, portanto `prisma.$transaction()` não se aplica. RN05/RN06 não são afetados. |
| V. Design System Liquid Glass | ✅ PASS | Cards usam `glass-card`; valores monetários via `<CurrencyDisplay />` (JetBrains Mono); receita/despesa usam `var(--status-income)`/`var(--status-expense)`; variações do comparativo usam os mesmos tokens (nunca `green-*`/`red-*`). |
| VI. Segurança e Validação | ✅ PASS | Todas as rotas chamam `auth()` primeiro (401 se ausente); query params validados com Zod (`lib/validations/report.ts`); `userId` vem exclusivamente da sessão. |
| VII. Testes Obrigatórios | ✅ PASS | `services/report.service.test.ts` cobre cálculo de saldo, taxa de economia (incl. divisão por zero), comparativo, top categorias/despesas e geração das linhas de CSV — com Prisma mockado (`jest-mock-extended`), igual ao padrão de `saving-plan-snapshot.service.test.ts`. |

**Proibições Absolutas** — nenhuma violada: sem `style` inline (cores via CSS vars/Tailwind), sem `red-*`/`green-*` (usa `--status-income`/`--status-expense`), Prisma só em `repositories/`, todas as queries filtram `userId`, nenhuma `Transaction` é deletada, nenhuma dependência nova, sem lógica de negócio em route handlers, sem `any`.

Nenhuma violação — Complexity Tracking não se aplica.

**Re-check pós-Fase 1**: `data-model.md` confirma que nenhuma entidade nova
do Prisma é necessária (apenas DTOs derivados de `Transaction`/`Category`);
os três contratos (`reports-monthly`, `reports-trend`, `reports-export`)
mantêm `auth()`/Zod/`userId`/`deletedAt: null` em todos os endpoints e usam
exclusivamente os tokens `--status-income`/`--status-expense` para
indicadores de variação. Nenhuma violação adicional introduzida pelo design.

## Project Structure

### Documentation (this feature)

```text
specs/004-monthly-reports-export/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   ├── reports-monthly.md
│   ├── reports-trend.md
│   └── reports-export.md
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
app/
├── (dashboard)/
│   └── reports/
│       └── page.tsx                       # Server Component — auth + render ReportsClient
└── api/
    └── reports/
        ├── monthly/route.ts                # GET ?month&year&compare
        ├── trend/route.ts                  # GET ?months (default 6)
        └── export/route.ts                 # GET ?format=csv&month&year → CSV stream

services/
├── report.service.ts                       # getMonthlyReport, getTrend, exportTransactions
└── report.service.test.ts                  # Jest + Prisma mock (jest-mock-extended)

repositories/
└── report.repository.ts                    # groupBy/findMany agregados, filtrados por userId/deletedAt

lib/
├── validations/
│   └── report.ts                           # Zod: monthlyQuerySchema, trendQuerySchema, exportQuerySchema
└── csv.ts                                   # toCsv(rows, columns) → string com BOM UTF-8

components/
└── reports/
    ├── reports-client.tsx                  # 'use client' — estado de período/comparação, orquestra fetch
    ├── period-selector.tsx                 # Select de mês/ano (shadcn select)
    ├── comparison-toggle.tsx               # Switch/checkbox "Comparar com período anterior"
    ├── summary-cards.tsx                   # 4 cards: receitas, despesas, saldo, taxa de economia (+ variação)
    ├── category-breakdown-table.tsx        # shadcn table: categoria | total | % | nº transações | ticket médio
    ├── top-expenses-list.tsx               # Top 5 maiores despesas
    ├── trend-bar-chart.tsx                 # Recharts BarChart — receitas vs. despesas (6 meses)
    ├── balance-trend-chart.tsx             # Recharts LineChart — evolução do saldo (6 meses)
    └── export-button.tsx                   # Aciona download de /api/reports/export
```

**Structure Decision**: Segue a estrutura fixa do projeto (Princípio II e
"Estrutura de Projeto" da constituição). Não há necessidade de novos models
Prisma — `report.repository.ts` consulta `Transaction`/`Category`
existentes. `trend-bar-chart.tsx` reaproveita o padrão visual de
`components/dashboard/balance-chart.tsx` (mesmos tokens de cor e tooltip),
mas vive em `components/reports/` por ser específico desta tela.
`balance-trend-chart.tsx` é o primeiro `LineChart` do projeto e segue os
mesmos tokens (`--status-income`/`--status-expense`/`--gray-*`).

## Complexity Tracking

> Nenhuma violação da Constitution Check — seção não aplicável.
