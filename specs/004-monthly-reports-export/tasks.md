# Tasks: Módulo de Relatórios — Relatório Mensal e Exportação CSV

**Input**: Design documents from `/specs/004-monthly-reports-export/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: Incluídos — testes unitários de `report.service.ts` são exigidos pelo
critério de aceite da spec e pela Constitution Principle VII (Prisma mockado
via `jest-mock-extended`, padrão de `services/saving-plan-snapshot.service.test.ts`).

**Organization**: Tasks agrupadas por user story (US1–US4, prioridades P1–P4
do spec.md) para implementação e teste independentes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode ser executado em paralelo (arquivos diferentes, sem dependências)
- **[Story]**: User story à qual a tarefa pertence (US1, US2, US3, US4)
- Caminhos de arquivo exatos em cada descrição

## Path Conventions

Next.js App Router (single project) — `app/`, `components/`, `services/`,
`repositories/`, `lib/`, `types/` na raiz do repositório, conforme
`plan.md` § Project Structure.

---

## Phase 1: Setup

**Purpose**: Tipos compartilhados para os DTOs definidos em `data-model.md`,
usados por repository, service, rotas e componentes desta feature.

- [X] T001 [P] Adicionar DTOs do relatório (`MetricWithComparison`, `MonthlyReport`, `CategorySummary`, `TopExpense`, `TrendPoint`, `ExportRow`) em `types/index.ts`, conforme `data-model.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Infraestrutura compartilhada que TODAS as user stories dependem
(cálculo de período, validação Zod, camada de repositório base).

**⚠️ CRITICAL**: Nenhuma user story pode começar antes desta fase estar completa.

- [X] T002 [P] Adicionar helpers `getPreviousMonthYear(month, year)` e `monthLabelBRT(month, year)` em `lib/utils.ts`, conforme `research.md` §3 e §6 (cálculo do mês civil anterior e rótulo curto pt-BR para o eixo X dos gráficos)
- [X] T003 [P] Criar `lib/validations/report.ts` com os schemas Zod `reportMonthlyQuerySchema`, `reportTrendQuerySchema` e `reportExportQuerySchema`, conforme `contracts/reports-monthly.md`, `contracts/reports-trend.md` e `contracts/reports-export.md`
- [X] T004 [P] Criar `repositories/report.repository.ts` com `getPeriodRangeUTC(month, year)` (conversão do mês civil BRT para intervalo `[start, end)` UTC, conforme `research.md` §3) e a query base de transações filtrando `userId` e `deletedAt: null` (RN01/RN02)

**Checkpoint**: Fundação pronta — as user stories podem começar.

---

## Phase 3: User Story 1 - Visão geral do mês selecionado (Priority: P1) 🎯 MVP

**Goal**: Entregar a visão central do relatório mensal: cards de resumo
(receitas, despesas, saldo, taxa de economia), tabela de categorias e top 5
maiores despesas do período selecionado.

**Independent Test**: Acessar `/reports` com o mês/ano padrão e confirmar que
os cards, a tabela de categorias e a lista de maiores despesas exibem valores
corretos para o período atual, incluindo o estado vazio quando não há
transações (spec.md User Story 1, Acceptance Scenarios 1-6).

### Tests for User Story 1 ⚠️

- [X] T005 [P] [US1] Escrever testes unitários de `getMonthlyReport()` em `services/report.service.test.ts` cobrindo: soma de receitas/despesas/saldo do período, `savingsRate` (incl. `null` quando `totalIncome === 0`), `topCategories` (ordenação por `total`, `percentage`, `averageTicket`), `topExpenses` (limite de 5, ordenado por `amount` desc), `isEmpty: true` sem transações, e filtros `userId`/`deletedAt: null` — Prisma mockado via `jest-mock-extended`, padrão de `services/saving-plan-snapshot.service.test.ts`

### Implementation for User Story 1

- [X] T006 [US1] Adicionar a `repositories/report.repository.ts` as funções de agregação por categoria e de listagem das maiores despesas do período (depende de T004)
- [X] T007 [US1] Implementar `getMonthlyReport(userId, month, year)` em `services/report.service.ts` (totais, `savingsRate`, `topCategories`, `topExpenses`, `isEmpty`; campos de comparação retornam `null`) para satisfazer os testes de T005
- [X] T008 [US1] Implementar o handler `GET /api/reports/monthly` em `app/api/reports/monthly/route.ts` (sessão via `auth()` → 401, validação com `reportMonthlyQuerySchema`, chamada a `report.service`, resposta conforme `contracts/reports-monthly.md`)
- [X] T009 [P] [US1] Criar `components/reports/period-selector.tsx` (dois `Select` shadcn — mês e ano —, conforme `research.md` §7)
- [X] T010 [P] [US1] Criar `components/reports/summary-cards.tsx` (cards Receitas/Despesas/Saldo/Taxa de Economia, `glass-card` + `CurrencyDisplay` + tokens `--status-income`/`--status-expense`)
- [X] T011 [P] [US1] Criar `components/reports/category-breakdown-table.tsx` (shadcn `Table`: categoria, total, % do total, nº de transações, ticket médio)
- [X] T012 [P] [US1] Criar `components/reports/top-expenses-list.tsx` (5 maiores despesas: valor, descrição, categoria)
- [X] T013 [US1] Criar `components/reports/reports-client.tsx` — componente cliente com estado de período (mês/ano), `fetch` de `GET /api/reports/monthly`, loading skeletons e estado vazio, renderizando T009-T012 (depende de T009-T012)
- [X] T014 [US1] Substituir o placeholder em `app/(dashboard)/reports/page.tsx` por um server component que renderiza `<ReportsClient />` (depende de T013)

**Checkpoint**: User Story 1 funcional e testável de forma independente —
relatório mensal com cards, categorias e maiores despesas.

---

## Phase 4: User Story 2 - Tendências ao longo do tempo (Priority: P2)

**Goal**: Exibir, na mesma tela, a evolução de receitas/despesas e do saldo
nos últimos 6 meses.

**Independent Test**: Acessar `/reports` e confirmar que o gráfico de barras
compara receitas e despesas dos últimos 6 meses e que o gráfico de linha
mostra a evolução do saldo, ambos em ordem cronológica, incluindo meses sem
transações com valores zerados (spec.md User Story 2, Acceptance Scenarios 1-3).

### Tests for User Story 2 ⚠️

- [X] T015 [P] [US2] Escrever testes unitários de `getTrend()` em `services/report.service.test.ts` cobrindo: retorno de exatamente `months` itens, ordem cronológica ascendente, e meses sem transações com `income`/`expense`/`balance` zerados — Prisma mockado

### Implementation for User Story 2

- [X] T016 [US2] Adicionar a `repositories/report.repository.ts` a função de totais mensais (receita/despesa) para um intervalo de `months` meses (depende de T004, T006)
- [X] T017 [US2] Implementar `getTrend(userId, months)` em `services/report.service.ts`, usando `monthLabelBRT` (T002) para o campo `label`, para satisfazer os testes de T015
- [X] T018 [US2] Implementar o handler `GET /api/reports/trend` em `app/api/reports/trend/route.ts` (sessão via `auth()` → 401, validação com `reportTrendQuerySchema`, resposta conforme `contracts/reports-trend.md`)
- [X] T019 [P] [US2] Criar `components/reports/trend-bar-chart.tsx` (Recharts `BarChart` receitas vs. despesas, seguindo o padrão visual de `components/dashboard/balance-chart.tsx`)
- [X] T020 [P] [US2] Criar `components/reports/balance-trend-chart.tsx` (Recharts `LineChart` da evolução do saldo, com pontos coloridos por sinal conforme `research.md` §6)
- [X] T021 [US2] Integrar o fetch de `GET /api/reports/trend` e os gráficos T019/T020 em `components/reports/reports-client.tsx` (depende de T013, T018, T019, T020)

**Checkpoint**: User Stories 1 e 2 funcionais de forma independente —
relatório mensal + gráficos de tendência.

---

## Phase 5: User Story 3 - Exportação dos dados do período (Priority: P3)

**Goal**: Permitir exportar todas as transações do período selecionado em
CSV (UTF-8 com BOM), com download direto no navegador.

**Independent Test**: Com um período que possua transações, acionar
"Exportar CSV" e confirmar que o arquivo é baixado sem nova aba, com nome
`cashmaker_MM-AAAA.csv`, colunas corretas e acentuação preservada; em um
período sem transações, confirmar que o arquivo contém apenas o cabeçalho
(spec.md User Story 3, Acceptance Scenarios 1-3).

### Tests for User Story 3 ⚠️

- [X] T022 [P] [US3] Escrever testes unitários de `exportTransactions()` em `services/report.service.test.ts` cobrindo: linhas CSV corretas (separador `;`, BOM, escaping de acentos/aspas/vírgulas), ordenação por `date` ascendente, e CSV contendo apenas o cabeçalho quando não há transações — Prisma mockado

### Implementation for User Story 3

- [X] T023 [P] [US3] Criar `lib/csv.ts` com o helper `toCsv()` (separador `;`, BOM UTF-8, escaping manual de campos, conforme `research.md` §1)
- [X] T024 [US3] Adicionar a `repositories/report.repository.ts` a função de listagem de transações do período ordenadas por `date` ascendente, para exportação (depende de T004)
- [X] T025 [US3] Implementar `exportTransactions(userId, month, year)` em `services/report.service.ts`, usando `lib/csv.ts` (T022), para satisfazer os testes de T023
- [X] T026 [US3] Implementar o handler `GET /api/reports/export` em `app/api/reports/export/route.ts` (sessão via `auth()` → 401, validação com `reportExportQuerySchema`, headers `Content-Type`/`Content-Disposition` e nome de arquivo `cashmaker_MM-AAAA.csv`, conforme `contracts/reports-export.md`)
- [X] T027 [P] [US3] Criar `components/reports/export-button.tsx` (dispara o download sem abrir nova aba)
- [X] T028 [US3] Integrar o botão de exportação em `components/reports/reports-client.tsx` (depende de T013, T027)

**Checkpoint**: User Stories 1-3 funcionais de forma independente —
relatório mensal + tendências + exportação CSV.

---

## Phase 6: User Story 4 - Comparação com o período anterior (Priority: P4)

**Goal**: Permitir ativar/desativar a comparação dos indicadores do período
selecionado com o mês civil imediatamente anterior, exibindo variação
percentual com indicação visual de melhora/piora.

**Independent Test**: Ativar "Comparar com período anterior" em um mês com
dados também no mês anterior e confirmar que cada card de resumo passa a
exibir a variação percentual (ou indicação de "sem base de comparação"
quando o período anterior é zero); desativar e confirmar que os cards voltam
a exibir apenas o valor atual (spec.md User Story 4, Acceptance Scenarios 1-5).

### Tests for User Story 4 ⚠️

- [X] T029 [P] [US4] Escrever testes unitários da lógica de comparação em `services/report.service.test.ts` cobrindo: `change` calculado via `percentageChange()`, `change: null` quando `previousValue === 0`, e todos os campos de comparação `null` quando `compare=false` — Prisma mockado

### Implementation for User Story 4

- [X] T030 [US4] Estender `getMonthlyReport(userId, month, year, compare)` em `services/report.service.ts` para, quando `compare=true`, calcular os totais do período anterior via `getPreviousMonthYear` (T002) e preencher `previousValue`/`change` de cada `MetricWithComparison`, conforme `research.md` §5, satisfazendo os testes de T029 (depende de T007, T002)
- [X] T031 [US4] Estender o handler `GET /api/reports/monthly` em `app/api/reports/monthly/route.ts` para validar e repassar o parâmetro `compare` (depende de T008)
- [X] T032 [P] [US4] Criar `components/reports/comparison-toggle.tsx` (toggle "Comparar com período anterior")
- [X] T033 [US4] Atualizar `components/reports/summary-cards.tsx` para exibir a variação percentual usando os tokens `--status-income`/`--status-expense` (melhora/piora) e "sem comparação" quando `change` for `null` (depende de T010)
- [X] T034 [US4] Integrar o estado do toggle de comparação em `components/reports/reports-client.tsx`, repassando `compare` ao fetch de `GET /api/reports/monthly` (depende de T013, T032, T033)

**Checkpoint**: Todas as user stories funcionais de forma independente.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Validação final cobrindo todas as user stories.

- [X] T035 [P] Executar os cenários de validação do `quickstart.md` ponta a ponta para as 4 user stories
- [X] T036 [P] Verificar responsividade de `/reports` em 360px, 768px e 1024px conforme `docs/design-system.md`
- [X] T037 Executar `pnpm lint`, `tsc --noEmit` e `pnpm test services/report.service.test.ts`, confirmando cobertura de saldo/taxa de economia/comparativo/CSV exigida pela Constitution Principle VII

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sem dependências — pode começar imediatamente
- **Foundational (Phase 2)**: Depende de Setup — BLOQUEIA todas as user stories
- **User Stories (Phase 3-6)**: Todas dependem da conclusão da Fase 2
  - Podem ser feitas em paralelo (se houver capacidade) ou em ordem de prioridade (P1 → P2 → P3 → P4)
- **Polish (Phase 7)**: Depende da conclusão das user stories desejadas

### User Story Dependencies

- **User Story 1 (P1)**: Após Foundational — sem dependência de outras stories
- **User Story 2 (P2)**: Após Foundational — integra-se a `reports-client.tsx` (T013) mas é testável de forma independente via a própria rota `/api/reports/trend`
- **User Story 3 (P3)**: Após Foundational — integra-se a `reports-client.tsx` (T013) mas é testável de forma independente via a própria rota `/api/reports/export`
- **User Story 4 (P4)**: Após Foundational — estende `getMonthlyReport` (T007) e `summary-cards.tsx` (T010) da User Story 1; testável de forma independente ativando/desativando o toggle

### Within Each User Story

- Testes (quando presentes) escritos e falhando ANTES da implementação
- Repository → Service → Route → Componentes → Integração em `reports-client.tsx`
- Story completa antes de avançar para a próxima prioridade

### Parallel Opportunities

- T001-T004 (Setup + Foundational) podem ser feitos em paralelo (arquivos diferentes)
- Dentro de cada user story, os componentes marcados `[P]` (ex.: T009-T012, T019-T020, T032) podem ser feitos em paralelo
- Testes marcados `[P]` podem ser escritos em paralelo com a definição da assinatura da função correspondente
- Após a Fase 2, US1-US4 podem ser desenvolvidas em paralelo por desenvolvedores diferentes, desde que a integração final em `reports-client.tsx` (T013/T021/T028/T034) seja sequenciada

---

## Parallel Example: User Story 1

```bash
# Testes e componentes de UI da User Story 1 em paralelo:
Task: "Escrever testes unitários de getMonthlyReport() em services/report.service.test.ts"
Task: "Criar components/reports/period-selector.tsx"
Task: "Criar components/reports/summary-cards.tsx"
Task: "Criar components/reports/category-breakdown-table.tsx"
Task: "Criar components/reports/top-expenses-list.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Fase 1: Setup
2. Completar Fase 2: Foundational (CRÍTICO — bloqueia todas as stories)
3. Completar Fase 3: User Story 1
4. **PARAR e VALIDAR**: testar User Story 1 de forma independente (substitui o placeholder de `/reports` por conteúdo real)
5. Deploy/demo se pronto

### Incremental Delivery

1. Setup + Foundational → fundação pronta
2. User Story 1 → testar independentemente → Deploy/Demo (MVP!)
3. User Story 2 → testar independentemente → Deploy/Demo
4. User Story 3 → testar independentemente → Deploy/Demo
5. User Story 4 → testar independentemente → Deploy/Demo
6. Cada story adiciona valor sem quebrar as anteriores

---

## Notes

- `[P]` = arquivos diferentes, sem dependências
- `[Story]` mapeia a tarefa à user story correspondente (rastreabilidade)
- Verificar que os testes falham antes de implementar (TDD)
- Fazer commit após cada tarefa ou grupo lógico
- Parar em cada checkpoint para validar a story de forma independente
