# Research: Múltiplas Contas Financeiras e Patrimônio Líquido (Net Worth)

Nenhum item do Technical Context ficou marcado como `NEEDS CLARIFICATION` —
o stack é o mesmo já aprovado nas features anteriores (`001`, `005`, `006`).
Este documento registra as decisões de design necessárias para resolver as
ambiguidades identificadas na spec (saldo "manual" de Investimento vs. "saldo
calculado em tempo real", transações legadas sem conta, exclusão de conta com
transações vinculadas) e outras escolhas de implementação.

## 1. Estratégia de cálculo de saldo de conta

**Decision**: `Account.balance` é um **saldo-base** (saldo inicial informado
na criação da conta, ou valor manualmente atualizado pelo usuário para contas
de Investimento). O saldo exibido/usado em qualquer cálculo é sempre:

```
saldo(conta) = Account.balance
              + Σ amount onde accountId = conta AND type = INCOME
              − Σ amount onde accountId = conta AND type = EXPENSE
              − Σ amount onde accountId = conta AND type = TRANSFER   (saída)
              + Σ amount onde toAccountId = conta AND type = TRANSFER (entrada)
  (todas as somas filtram deletedAt: null)
```

Para Cartão de Crédito, um `saldo(conta)` negativo representa a fatura atual
("saldo devedor" = `max(0, −saldo(conta))`). Para Investimento, o usuário
atualiza `Account.balance` diretamente (PATCH) — não é necessário registrar
transações para refletir valorização/desvalorização, mas se o usuário
registrar transferências para a conta (ex.: aporte), elas entram na fórmula
normalmente.

**Rationale**: nenhum valor de saldo é persistido/mutado a cada transação
(consistente com RN06 — "status sempre calculado em runtime, nunca
persistido" — mesmo princípio aplicado ao Saving Plan). Uma única fórmula
cobre os 5 tipos de conta, o "saldo inicial" (FR — assumptions do spec), o
"saldo manual" de Investimento (FR-005) e o "saldo devedor"/"limite
disponível" de Cartão de Crédito (FR-004), sem precisar de um novo tipo de
transação "ajuste" nem de lógica de reconciliação.

**Alternatives considered**:
- *Saldo mantido incrementalmente* (atualizar `Account.balance` a cada
  create/update/delete de transação dentro de `prisma.$transaction()`):
  rejeitado — exigiria tocar em todo o ciclo de vida de `Transaction`
  (create/update/soft-delete) para manter dois saldos sincronizados em
  transações multi-tabela, alto risco de dessincronização, e o projeto já
  tem o precedente (`SavingPlan`/`Budget`) de calcular tudo em runtime via
  `groupBy`.
- *Novo `TransactionType.ADJUSTMENT`* para saldo inicial e atualizações de
  Investimento: rejeitado — adiciona um terceiro tipo de transação "invisível"
  ao usuário que precisaria ser filtrado em todos os relatórios/dashboard
  (igual ao `TRANSFER`, mas sem nenhum dos seus controles de UI), aumentando a
  superfície de exclusão sem necessidade — o saldo-base resolve o mesmo caso
  com um único campo.

## 2. `categoryId` opcional em `Transaction`

**Decision**: `Transaction.categoryId` passa de obrigatório para opcional
(`String?` / `Category?`). Transações `TRANSFER` são criadas com
`categoryId: null`. `INCOME`/`EXPENSE` continuam exigindo categoria — a
validação Zod (`transactionSchema`) usa `.refine()` para tornar `categoryId`
obrigatório apenas quando `type !== 'TRANSFER'`, e o fallback "Outros" (RN04)
em `transaction.service.ts` só é aplicado para `INCOME`/`EXPENSE`.

**Rationale**: queries que agrupam por categoria (dashboard, relatórios,
budget) já filtram `type: 'EXPENSE'` explicitamente, então `categoryId: null`
em transferências não exige nenhuma mudança nessas queries. Criar uma
categoria de sistema "Transferência" foi descartado por poluir a lista de
categorias do usuário (RN04 — categorias padrão) e por exigir tratamento
especial em telas de categoria (não pode ser excluída/renomeada como as
demais, mas tecnicamente seria igual a qualquer outra).

**Alternatives considered**:
- Categoria de sistema fixa "Transferência" (`isDefault: true`, não
  exibida na tela de Categorias): rejeitado — exigiria uma exceção visível em
  `categories/page.tsx` e em qualquer lugar que itere categorias do usuário,
  por um ganho marginal (evitar `categoryId: null`).

## 3. Exclusão de transferências dos totais de receita/despesa (FR-012)

**Decision**: nenhuma mudança é necessária em
`dashboardService`/`reportService`/`transactionRepository.getBalance` para
excluir `TRANSFER` — todos esses métodos já calculam `income`/`expense`
buscando especificamente `r.type === 'INCOME'` / `r.type === 'EXPENSE'` no
resultado de `groupBy(['type'])`; um terceiro grupo `TRANSFER` simplesmente
não é lido por nenhum desses lookups. Apenas
`transactionRepository.findAllByUser` precisa do novo filtro opcional
`accountId` (item 5) para o extrato por conta.

**Rationale**: verificado em `services/dashboard.service.ts` (`sumByType`,
`getSummary`, `getMonthlyEvolution`, `getCategoryInsights`),
`repositories/transaction.repository.ts` (`getBalance`,
`findAllByUser`/`aggr`) e `services/report.service.ts` — todos usam
`r.type === 'INCOME' | 'EXPENSE'` para extrair os totais, nunca somam "tudo
que não for X". FR-012 é satisfeito por construção.

## 4. Guard de exclusão de conta (FR-013)

**Decision**: `account.service.ts#delete` verifica
`prisma.transaction.count({ where: { OR: [{ accountId }, { toAccountId:
accountId }] } })` (sem filtro `deletedAt`, pois transações soft-deleted
ainda "pertencem" à conta para fins de histórico). Se `count > 0`, o service
lança um erro de domínio (`ACCOUNT_HAS_TRANSACTIONS`) e a rota retorna `409`
— a UI então oferece apenas "Desativar" (`PATCH { isActive: false }`). Se
`count === 0`, `prisma.account.delete()` remove a linha permanentemente.

**Rationale**: mesmo padrão de guard já usado para exclusão de categoria
(RN04 — "categoria com transações vinculadas não pode ser excluída"), agora
aplicado a `Account`. Como `Account` não é `Transaction`, a Proibição
Absoluta nº6 (nunca deletar `Transaction` fisicamente) não impede o hard
delete de uma conta sem histórico.

## 5. Extrato por conta (FR-009) — reaproveitar `/transactions`

**Decision**: clicar em um card de conta navega para
`/transactions?accountId={id}`. `transactionFiltersSchema` ganha
`accountId: z.string().optional()`, e `transactionRepository.findAllByUser`
adiciona `...(accountId && { OR: [{ accountId }, { toAccountId: accountId }] }
)` ao `where` (para que transferências apareçam no extrato de **ambas** as
contas — US2-AC4). A página `/transactions` lê `accountId` da query string,
exibe um chip "Filtrando por conta: {nome}" com botão para limpar o filtro
(`router.push('/transactions')`), e passa o nome da conta resolvido via
`GET /api/accounts` (já carregado para o seletor de conta no formulário).

**Rationale**: a spec exige apenas "abrir uma visão de extrato filtrado pela
conta" (US1-AC4) — a tela `/transactions` já é exatamente essa visão
(filtros, paginação, totais). Criar `/accounts/[id]` como página própria
duplicaria toda a lógica de listagem/paginação/filtros sem trazer requisito
adicional.

**Alternatives considered**:
- Página dedicada `/accounts/[id]` com sua própria lista de transações:
  rejeitado — duplicação de `app/(dashboard)/transactions/page.tsx` e
  `transaction-row.tsx` sem ganho funcional; a spec não pede nenhuma visão
  exclusiva de conta além do extrato.

## 6. Ícones por tipo de conta (FR-006)

**Decision**: mapa estático `AccountType → Lucide icon` em
`components/accounts/account-icon.tsx`, conforme definido na spec:
`CHECKING → Landmark`, `SAVINGS → PiggyBank`, `CREDIT_CARD → CreditCard`,
`WALLET → Wallet`, `INVESTMENT → TrendingUp`. Não há campo `icon` em
`Account` — o ícone é 100% derivado do `type`.

**Rationale**: a spec já fixa os ícones por tipo (não é uma preferência do
usuário); um campo `icon` extra seria um grau de liberdade não solicitado e
aumentaria a superfície de validação/migração sem requisito correspondente.
`Account.color`, por outro lado, é livre (escolha visual do usuário) e
permanece como campo editável, seguindo o padrão `--cat-color` já usado para
categorias (aqui `--acc-color`).

## 7. Snapshot mensal de patrimônio líquido — extensão do cron

**Decision**: `net-worth-snapshot.service.ts#runMonthlySnapshot(now)` segue
exatamente o padrão de `saving-plan-snapshot.service.ts`:
`net-worth-snapshot.repository.ts#findUsersWithAccounts()` retorna os
`userId` distintos com pelo menos uma `Account` (`isActive: true`); para cada
um, `account.service.ts#getNetWorth(userId)` calcula `{ assets, liabilities,
netWorth }`, e `upsertForMonth(userId, month, year, ...)` grava em
`NetWorthSnapshot` com `@@unique([userId, month, year])`. A chamada é
adicionada em `app/api/cron/fixed-expenses/route.ts`, no mesmo bloco
`if (day === 1)` que já existe para `savingPlanSnapshotService`.

**Rationale**: reaproveita 100% da infraestrutura de cron já validada em
`001-saving-plan-snapshots` (mesmo `CRON_SECRET`, mesmo gatilho "dia 1 BRT",
mesma forma de log/erro acumulado), sem criar uma nova entrada em
`vercel.json`.

## 8. Gráfico de evolução do patrimônio líquido (US3)

**Decision**: `components/accounts/net-worth-chart.tsx` busca
`GET /api/accounts/net-worth/snapshots` (histórico ordenado) e monta os
pontos do gráfico combinando os snapshots com um ponto "Atual" calculado a
partir do patrimônio líquido em tempo real (já retornado por
`GET /api/accounts`) — mesmo padrão de `buildChartData` em
`app/(dashboard)/saving-plans/page.tsx` (FR-008 daquela feature: "ponto de
criação calculado no cliente" + snapshots reais). Estado vazio (sem nenhum
snapshot ainda) exibe placeholder informativo, conforme US3-AC2.

**Rationale**: consistência com o componente de evolução já existente para
Saving Plans — mesma biblioteca (`LineChart`/Recharts), mesma estratégia de
combinar "ponto atual" + histórico mensal, mesmo tratamento de estado vazio.
