# Research — Orçamento por Categoria (Budget)

Todas as áreas de incerteza técnica foram resolvidas com base nas convenções
já estabelecidas no projeto (constituição + código existente, especialmente
`specs/004-monthly-reports-export`). Não restam itens `NEEDS CLARIFICATION`.

## 1. Novo model `Budget` e relação com `Category`

- **Decision**: Adicionar `model Budget` ao `prisma/schema.prisma` com
  `@@unique([userId, categoryId, month, year])` e
  `@@index([userId, month, year])`. A relação `Budget.category` usa
  `onDelete: Cascade` (assim como `Category.user` já faz com `User`), e
  `User.budgets Budget[]` / `Category.budgets Budget[]` são adicionadas como
  relações inversas.
- **Rationale**: O Edge Case "o que acontece quando o usuário exclui uma
  categoria com orçamento definido?" é resolvido no nível do banco —
  excluir a categoria remove automaticamente seus orçamentos, sem deixar
  registros órfãos. Como `categoryService.delete` já bloqueia exclusão de
  categorias padrão (RN03/Princípio III) e de categorias com transações
  (RN04), na prática só categorias personalizadas sem transações (mas
  possivelmente com orçamento) podem ser excluídas — o cascade evita um
  guard adicional redundante.
- **Alternatives considered**:
  - Bloquear exclusão de categoria com orçamento vinculado (novo guard em
    `categoryService.delete`, similar a `hasTransactions`): rejeitado por
    adicionar uma regra de produto não solicitada na spec (a spec não pede
    para impedir exclusão de categoria por causa de orçamento) — `onDelete:
    Cascade` é suficiente e não deixa dados inconsistentes.

## 2. Cálculo de gasto real por categoria/mês

- **Decision**: `budget.repository.ts` usa `prisma.transaction.groupBy({ by:
  ['categoryId'], where: { userId, deletedAt: null, type: 'EXPENSE', date: {
  gte: start, lt: end } }, _sum: { amount: true } })` — mesmo padrão de
  `reportRepository.getCategorySummaries`. `{ start, end }` vêm de
  `getPeriodRangeUTC(month, year)`.
- **Rationale**: Reaproveita o padrão de agregação já validado em
  `specs/004-monthly-reports-export` (RN01/RN02 — filtra `userId` e
  `deletedAt: null`).
- **Alternatives considered**: Carregar todas as transações do período em
  memória e somar manualmente — rejeitado, `groupBy` já resolve isso no
  banco com melhor performance (NFR de API < 500ms).

## 3. Relocar `getPeriodRangeUTC` para `lib/utils.ts`

- **Decision**: Mover a função `getPeriodRangeUTC(month, year)` —
  atualmente definida e exportada em `repositories/report.repository.ts` —
  para `lib/utils.ts`, junto das demais funções de data/hora
  (`currentMonthYearBRT`, `getPreviousMonthYear`, `monthLabelBRT`).
  `report.repository.ts` e `report.service.ts` passam a importar de
  `lib/utils.ts`; `budget.repository.ts` faz o mesmo.
- **Rationale**: `getPeriodRangeUTC` é uma função pura de data (não usa
  `prisma`) e já é consumida por `report.service.ts` além de
  `report.repository.ts` — pertence naturalmente ao módulo de helpers de
  data/hora (RN06), não a um repository específico. Evita import
  cross-repository (`budget.repository.ts` importando de
  `report.repository.ts`).
- **Alternatives considered**:
  - `budget.repository.ts` importar `getPeriodRangeUTC` diretamente de
    `repositories/report.repository.ts`: rejeitado — acopla dois
    repositories de features diferentes a uma função utilitária que não é
    Prisma-específica.
  - Duplicar a função em `budget.repository.ts`: rejeitado — duplicação
    desnecessária de uma função de 5 linhas já existente e testada.

## 4. Resumo geral (FR-007) — total orçado vs. total gasto

- **Decision**: `summary.totalBudgeted` = soma de `amount` de todos os
  orçamentos do período. `summary.totalSpent` = soma do gasto real de
  **todas** as categorias com transações de despesa no período, orçadas ou
  não (mesmo conjunto usado para a seção "Sem orçamento").
- **Rationale**: Resolve o Edge Case "como o resumo geral se comporta com
  categorias sem orçamento?" — `totalSpent` reflete o gasto real total do
  mês (comparável ao "Despesas" do dashboard/relatórios), enquanto
  `totalBudgeted` reflete apenas o que foi planejado. A diferença entre os
  dois já comunica visualmente quanto do gasto total está "fora do
  planejamento".
- **Alternatives considered**: `totalSpent` somando apenas categorias
  orçadas — rejeitado, tornaria o resumo geral menos representativo do gasto
  real do mês e incoerente com os totais já exibidos no dashboard.

## 5. Barra de progresso com 3 estados de cor

- **Decision**: Novo componente `components/budget/budget-progress-bar.tsx`,
  implementado com `<div>`s e Tailwind (sem nova dependência shadcn/Radix).
  A largura da barra de preenchimento usa `style={{ width: `${pct}%` }}`
  (permitido — Princípio V só restringe `style` inline para **cores**, não
  para dimensões calculadas). A cor do preenchimento é definida via
  `className` condicional mapeando para `bg-[var(--status-income)]`
  (0–79%), `bg-[var(--status-warn)]` (80–99%) e `bg-[var(--status-expense)]`
  (100%+).
- **Rationale**: O componente `progress` do shadcn/ui (baseado em
  `@radix-ui/react-progress`) não está instalado e exigiria uma dependência
  nova (Proibição 7) só para depois ser totalmente re-estilizado com os 3
  estados de cor do design system — uma barra de progresso com 2 `div`s é
  suficiente e mais simples.
- **Alternatives considered**: `npx shadcn@latest add progress` — rejeitado,
  dependência nova sem ganho real sobre a implementação simples com Tailwind.

## 6. Alertas em tempo real (US2 — FR-011/FR-012) sem duplicar `feature 006`

- **Decision**: `transaction.service.ts` (`create`/`update`) chama
  `budgetService.getCategoryProgress(userId, categoryId, month, year)` —
  onde `{ month, year } = currentMonthYearBRT(new Date(transaction.date))`
  — **após** persistir a transação, e inclui o resultado na resposta da API
  como campo opcional `budgetAlert`:
  `{ categoryName, amount, spent, percentage, status: 'warning' | 'exceeded' }
  | null` (`null` quando não há orçamento definido ou `percentage < 80`). O
  componente `transaction-form.tsx` lê `budgetAlert` da resposta e dispara
  `toast.warning(...)` (80–99%) ou `toast.error(...)` (100%+) via Sonner.
- **Rationale**: Mantém a Arquitetura em Camadas (Princípio II) — o
  `transaction.service` chama o `budget.service` (chamada service→service,
  já existe precedente em `saving-plan.service.ts` ao orquestrar
  `SavingPlanSnapshot`), evitando que o componente cliente faça uma segunda
  chamada HTTP (`fetch('/api/budget/progress')`) só para decidir o toast.
  Não há regra de deduplicação para o toast in-app: cada criação/edição de
  transação que resultar em `percentage >= 80` exibe o aviso correspondente
  — diferente da regra "uma vez por mês por categoria" do `feature
  006-email-notifications-alerts`, que é exclusiva dos emails.
- **Alternatives considered**:
  - Cliente chama `GET /api/budget/progress` após salvar a transação:
    rejeitado — round-trip extra e viola a diretriz de evitar fetch HTTP
    interno quando o service pode ser chamado diretamente.
  - Repetir a regra "uma vez por mês" também no toast in-app: rejeitado —
    não há requisito da spec para isso, e o usuário se beneficia de ver o
    aviso a cada lançamento relevante (feedback imediato), diferente de um
    email recorrente.

## 7. "Replicar orçamento do mês anterior" (US3 — FR-009)

- **Decision**: `budgetService.replicatePrevious(userId, month, year)`:
  1. Calcula `{ month: prevMonth, year: prevYear } =
     getPreviousMonthYear(month, year)`.
  2. Busca orçamentos do mês anterior (`prevBudgets`). Se vazio, retorna
     `{ replicated: 0 }` sem alterações.
  3. Busca orçamentos já existentes no mês/ano de destino e monta o conjunto
     de `categoryId`s já orçados.
  4. Cria, via `prisma.budget.createMany({ data: [...], skipDuplicates: true
     })`, apenas os orçamentos de `prevBudgets` cujo `categoryId` não está
     no conjunto de destino.
  5. Retorna `{ replicated: <quantidade criada> }`.
- **Rationale**: `createMany` com `skipDuplicates: true` é uma proteção
  adicional consistente com a constraint `@@unique([userId, categoryId,
  month, year])`, mas o filtro explícito por `categoryId` já garante o
  comportamento "não sobrescreve" (FR-009/AC2) e permite reportar quantos
  orçamentos foram de fato replicados.
- **Alternatives considered**: `upsert` em loop para cada orçamento do mês
  anterior — rejeitado, faria update silencioso em orçamentos já existentes
  no mês de destino, violando "não sobrescrever".

## 8. Validação do valor do orçamento (FR-010)

- **Decision**: `lib/validations/budget.ts` define
  `amount: z.coerce.number().positive('Valor deve ser positivo').max(999999.99,
  'Valor máximo é R$ 999.999,99')`, seguindo o mesmo padrão de
  `transactionSchema.amount`.
- **Rationale**: Consistente com a validação já usada para valores
  monetários no projeto (`lib/validations/transaction.ts`).
- **Alternatives considered**: Validar apenas no frontend — rejeitado,
  Princípio VI exige validação Zod no servidor para toda entrada.
