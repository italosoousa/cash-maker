# Data Model — Módulo de Relatórios

Esta feature **não introduz novos models Prisma** — todas as entidades abaixo
são DTOs (Data Transfer Objects) computados a partir dos models existentes
`Transaction` e `Category` (ver `prisma/schema.prisma`). Nenhuma migration é
necessária.

## Entidades existentes utilizadas (somente leitura)

- **Transaction**: `userId`, `categoryId`, `type` (`INCOME`/`EXPENSE`),
  `amount` (Decimal), `description`, `date`, `source`, `deletedAt`. Todas as
  queries filtram `userId` (RN01) e `deletedAt: null` (RN02).
- **Category**: `id`, `name`, `icon`, `color`, `isDefault`. Usada para anexar
  nome/ícone/cor à `CategorySummary` e `TopExpense`.

## DTOs novos (resposta das APIs / contratos)

### MetricWithComparison

Representa um indicador numérico com variação opcional em relação ao período
anterior (FR-010/FR-011, Research #5).

| Campo          | Tipo            | Descrição                                                                 |
|-----------------|-----------------|----------------------------------------------------------------------------|
| `value`         | `number`        | Valor do indicador no período selecionado.                                |
| `previousValue` | `number \| null`| Valor do mesmo indicador no período anterior (`null` se comparação off).  |
| `change`        | `number \| null`| Variação percentual; `null` quando `previousValue` é `0`/indisponível.    |

### MonthlyReport

Resposta de `GET /api/reports/monthly` (FR-002 a FR-004, FR-015).

| Campo           | Tipo                          | Descrição                                                       |
|------------------|-------------------------------|-------------------------------------------------------------------|
| `month`          | `number` (1–12)               | Mês do período relatado.                                          |
| `year`           | `number`                       | Ano do período relatado.                                          |
| `totalIncome`    | `MetricWithComparison`         | Soma de `Transaction.amount` onde `type = INCOME`.                |
| `totalExpense`   | `MetricWithComparison`         | Soma de `Transaction.amount` onde `type = EXPENSE`.               |
| `balance`        | `MetricWithComparison`         | `totalIncome.value - totalExpense.value`.                         |
| `savingsRate`    | `MetricWithComparison \| null` | `(totalIncome - totalExpense) / totalIncome * 100`; `null` se `totalIncome.value === 0` (Research #4). |
| `topCategories`  | `CategorySummary[]`            | Resumo de despesas por categoria, ordenado por `total` desc.       |
| `topExpenses`    | `TopExpense[]`                 | As 5 maiores despesas do período, ordenadas por `amount` desc.    |
| `isEmpty`        | `boolean`                       | `true` quando não há nenhuma transação no período (FR-013).       |

Quando `compare=false` (ou ausente), `previousValue` e `change` de cada
`MetricWithComparison` são `null` e o frontend não exibe variações.

### CategorySummary

Linha da tabela de categorias (FR-003).

| Campo           | Tipo     | Descrição                                                                 |
|------------------|----------|------------------------------------------------------------------------------|
| `categoryId`     | `string` | Id da categoria.                                                              |
| `name`           | `string` | Nome (já considerando renomes do usuário; "Outros" para sem categoria).      |
| `icon`           | `string` | Nome do ícone Lucide.                                                         |
| `color`          | `string` | Cor hex da categoria.                                                         |
| `total`          | `number` | Soma das despesas da categoria no período.                                   |
| `percentage`     | `number` | `total / totalExpense * 100`, arredondado.                                   |
| `transactionCount`| `number`| Número de transações de despesa da categoria no período.                     |
| `averageTicket`  | `number` | `total / transactionCount` (0 se `transactionCount === 0`, mas categorias com 0 transações não aparecem). |

### TopExpense

Item da lista das 5 maiores despesas (FR-004).

| Campo         | Tipo     | Descrição                              |
|----------------|----------|-------------------------------------------|
| `id`           | `string` | Id da transação.                          |
| `description`  | `string` | Descrição da despesa.                     |
| `amount`       | `number` | Valor (positivo).                         |
| `date`         | `string` | Data ISO (UTC) da transação.              |
| `categoryName` | `string` | Nome da categoria.                        |
| `categoryColor`| `string` | Cor hex da categoria.                     |

### TrendPoint

Item da resposta de `GET /api/reports/trend` (FR-005/FR-006).

| Campo     | Tipo     | Descrição                                              |
|------------|----------|------------------------------------------------------------|
| `month`    | `number` (1–12) | Mês do ponto.                                       |
| `year`     | `number` | Ano do ponto.                                              |
| `label`    | `string` | Rótulo curto pt-BR (ex.: "Jan/26"), para uso direto no eixo X do gráfico. |
| `income`   | `number` | Total de receitas do mês (0 se não houver transações).     |
| `expense`  | `number` | Total de despesas do mês (0 se não houver transações).     |
| `balance`  | `number` | `income - expense`.                                        |

A lista é sempre ordenada por `(year, month)` ascendente (Edge Case: meses
sem transações aparecem com `income`/`expense`/`balance` zerados, sem
quebrar a sequência).

### ExportRow (linha do CSV)

Estrutura interna usada por `lib/csv.ts` para montar `GET
/api/reports/export` (FR-007 a FR-009).

| Coluna (header CSV) | Campo de origem                              | Formato                          |
|----------------------|-----------------------------------------------|-------------------------------------|
| `Data`               | `Transaction.date`                            | `dd/mm/aaaa` (`America/Sao_Paulo`)  |
| `Descrição`          | `Transaction.description`                     | texto                                |
| `Categoria`          | `Category.name`                               | texto                                |
| `Tipo`               | `Transaction.type`                            | `"Receita"` \| `"Despesa"`          |
| `Valor`              | `Transaction.amount`                          | número com `,` decimal (pt-BR)      |
| `Origem`             | `Transaction.source` (+ `importFrom`/`bank` quando `IMPORT`) | `"Manual"` \| `"Automático"` \| `"Importação (Nubank)"` etc. |

Linhas ordenadas por `date` ascendente. Quando o período não tem transações,
o CSV contém apenas a linha de cabeçalho (Acceptance Scenario 3 da User Story
3).
