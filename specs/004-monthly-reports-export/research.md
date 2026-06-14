# Research — Módulo de Relatórios

Todas as áreas de incerteza técnica da feature foram resolvidas com base nas
convenções já estabelecidas no projeto (constituição + código existente).
Não restam itens `NEEDS CLARIFICATION`.

## 1. Geração do CSV (UTF-8 com BOM, download direto)

- **Decision**: Gerar o CSV manualmente em `lib/csv.ts` (função
  `toCsv(rows: Record<string, string | number>[], columns: { key: string;
  header: string }[]): string`) que monta as linhas separadas por `;`
  (compatível com Excel pt-BR), escapa campos contendo `;`, `"` ou quebras de
  linha envolvendo-os em aspas duplas (dobrando aspas internas), e prefixa o
  resultado com o BOM `﻿`. A rota `app/api/reports/export/route.ts`
  retorna um `Response` com `Content-Type: text/csv; charset=utf-8` e
  `Content-Disposition: attachment; filename="cashmaker_MM-AAAA.csv"`.
- **Rationale**: Evita adicionar dependência nova (Princípio I — Proibição
  7). O volume de dados (transações de um usuário em um mês) é pequeno o
  suficiente para montar a string inteira em memória sem impacto de
  performance. `;` como separador é o padrão do Excel configurado para
  pt-BR (que usa `,` como separador decimal), evitando que valores
  monetários como `1.234,56` quebrem o parsing de colunas.
- **Alternatives considered**:
  - Biblioteca `papaparse`/`csv-stringify`: rejeitada — dependência nova sem
    justificativa (Proibição 7), problema é simples o suficiente para
    resolver com uma função utilitária.
  - Separador `,`: rejeitado — conflita com a vírgula decimal usada em
    valores monetários brasileiros (`R$ 1.234,56`), exigiria normalizar
    números para ponto decimal e quebraria a expectativa do usuário ao abrir
    no Excel pt-BR.

## 2. Camada de acesso a dados (repository vs. reuso do `dashboard.service`)

- **Decision**: Criar `repositories/report.repository.ts` com queries
  Prisma dedicadas (`groupBy` por tipo/categoria, `findMany` para top
  despesas e exportação, `aggregate` para totais), todas recebendo `userId` e
  intervalo de datas (`{ gte, lt }`) e filtrando `deletedAt: null`. O
  `services/report.service.ts` chama exclusivamente este repository.
- **Rationale**: Segue o Princípio II à risca (Route Handler → Service →
  Repository → Prisma). `services/dashboard.service.ts` acessa `prisma`
  diretamente — um desvio pré-existente fora do escopo desta feature — mas o
  código novo não deve repetir esse padrão.
- **Alternatives considered**:
  - Reaproveitar `dashboardService.getMonthlyEvolution`/`getCategoryBreakdown`
    diretamente: rejeitada — essas funções acessam `prisma` direto (viola
    Princípio II para código novo) e foram desenhadas para os períodos do
    dashboard (`today/week/month/year/custom`), não para "mês/ano específico
    + mês anterior para comparação" exigido aqui. A lógica de agregação é
    semelhante, mas as queries do novo repository são parametrizadas por
    `{ start, end }` explícitos, reaproveitando o *padrão* (não o código).

## 3. Cálculo de período (mês/ano selecionado e "período anterior")

- **Decision**: Dado `month` (1–12) e `year`, o período é
  `[start, end) = [YYYY-MM-01T00:00:00 BRT, (YYYY-MM+1)-01T00:00:00 BRT)`,
  convertido para UTC antes de consultar o banco (RN06). O "período anterior"
  é sempre o mês civil imediatamente anterior (dezembro do ano anterior
  quando `month === 1`), calculado com aritmética de mês/ano (sem depender de
  `Date` para subtração de meses, evitando bugs de overflow de dia).
- **Rationale**: Consistente com `getPeriodRange()` em
  `services/dashboard.service.ts`, que já resolve `America/Sao_Paulo` via
  `toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })`. Reaproveitar
  esse padrão (não a função, ver item 2) garante consistência de fuso horário
  com o resto do sistema.
- **Alternatives considered**:
  - `date-fns` `startOfMonth`/`subMonths`: já é dependência existente e
    poderia ser usada, mas exigiria cuidado extra com fuso horário
    (`date-fns` opera em horário local do processo, não necessariamente
    `America/Sao_Paulo`). Optou-se por aritmética explícita de
    `{ month, year }` para manter paridade exata com o padrão já usado no
    dashboard.

## 4. Taxa de economia e divisão por zero

- **Decision**: `savingsRate = totalIncome > 0 ? ((totalIncome -
  totalExpense) / totalIncome) * 100 : null`. Quando `null`, a API retorna
  `savingsRate: null` e o frontend exibe "—" / "Indisponível" em vez de `0%`
  ou `NaN%`.
- **Rationale**: Resolve diretamente o Edge Case e a Assumption do `spec.md`
  (FR-015) — `0%` seria enganoso (sugere "economizou exatamente nada" em vez
  de "não há receita para calcular uma taxa").
- **Alternatives considered**: Retornar `0` — rejeitado por ambiguidade
  semântica descrita acima.

## 5. Comparativo com período anterior — indicadores sem base de comparação

- **Decision**: Para cada indicador (receita, despesa, saldo, taxa de
  economia), a API retorna `{ value, previousValue, change }` onde `change`
  é a variação percentual (`percentageChange` de `lib/utils.ts`, já
  existente) ou `null` quando `previousValue` for `0`/`null` (sem base de
  comparação) — exceto quando ambos os valores são iguais a zero, caso em que
  `change` é `0`. O frontend usa `change === null` para exibir "sem
  comparação" em vez de uma porcentagem.
- **Rationale**: `lib/utils.ts` já expõe `percentageChange(current, previous)`
  retornando `current > 0 ? 100 : 0` quando `previous === 0` — esse
  comportamento é adequado para o dashboard, mas para relatórios o requisito
  (FR da User Story 4 / Edge Cases) é distinguir explicitamente "sem dados no
  período anterior" de "variação de 0%". O service envolve o resultado de
  `percentageChange` com essa checagem adicional de `previousValue === 0`.
- **Alternatives considered**: Sempre retornar um número (usar
  `percentageChange` puro) — rejeitado porque o Acceptance Scenario 4 da User
  Story 4 exige uma indicação distinta de "sem base de comparação".

## 6. Gráfico de evolução do saldo (Recharts `LineChart`)

- **Decision**: Novo componente `components/reports/balance-trend-chart.tsx`
  usando `LineChart`/`Line`/`CartesianGrid`/`XAxis`/`YAxis`/`Tooltip` de
  Recharts 3.8, com os mesmos tokens visuais de
  `components/dashboard/balance-chart.tsx` (grid pontilhado `--gray-300`,
  eixo `--gray-500`, fonte Inter, tooltip em `glass-card`). A linha de saldo
  usa `var(--status-income)` quando positiva e `var(--status-expense)` quando
  negativa não é viável com uma única `<Line>` (Recharts não faz
  bicromia por segmento nativamente) — decisão: usar uma cor neutra de
  destaque (`--gray-900` ou um token de "saldo" se existir) para a linha, com
  pontos (`dot`) coloridos via `var(--status-income)`/`var(--status-expense)`
  conforme o sinal de cada mês, usando a prop `dot` customizada do Recharts.
- **Rationale**: Mantém consistência visual sem introduzir bibliotecas de
  gráficos novas (Princípio I). A coloração por ponto comunica meses
  positivos/negativos sem exigir gradientes complexos.
- **Alternatives considered**: Dividir em duas `<Line>` (uma para valores
  positivos, outra para negativos) — rejeitada por complexidade
  desproporcional ao valor entregue; pontos coloridos já comunicam a
  informação necessária (FR-006).

## 7. Seletor de período (mês/ano)

- **Decision**: `components/reports/period-selector.tsx` com dois `Select`
  do shadcn/ui — um para o mês (12 opções, nomes em pt-BR) e um para o ano
  (intervalo gerado a partir do ano atual, ex.: últimos 5 anos). Estado
  controlado pelo `reports-client.tsx`, que re-busca os dados dos três
  endpoints ao mudar mês ou ano.
- **Rationale**: `select.tsx` (shadcn) já está disponível e é usado em outras
  telas (`transactions`, `transaction-form`). Evita introduzir um novo padrão
  de date picker apenas para granularidade de mês/ano — `calendar`/`date-picker`
  são para datas completas, não mês/ano.
- **Alternatives considered**: `<input type="month">` nativo — rejeitado por
  inconsistência visual entre browsers e por não seguir o Design System
  (Liquid Glass / shadcn).
