# Quickstart — Múltiplas Contas Financeiras e Patrimônio Líquido (`/accounts`)

Guia de validação manual e automatizada da feature de contas e patrimônio
líquido. Pressupõe a feature já implementada conforme `plan.md`,
`data-model.md` e `contracts/`.

## Pré-requisitos

- Dependências instaladas: `pnpm install`
- Banco configurado (`.env.local` com `DATABASE_URL`) e migration aplicada:

```bash
npx prisma migrate dev --name add_accounts_and_net_worth
npx prisma generate
```

- Um usuário de teste autenticado (use os seeds existentes se necessário):

```bash
pnpm seed:users
pnpm seed:transactions
```

## 1. Testes automatizados do service (mocks de Prisma)

```bash
pnpm test services/account.service.test.ts
pnpm test services/net-worth-snapshot.service.test.ts
```

Cenários esperados — `account.service.test.ts` (ver `data-model.md` e
`research.md`):

- **Saldo**: conta `CHECKING` com `balance = 1000` (saldo-base) + receitas de
  `500` + despesas de `200` ⇒ saldo `1300`.
- **Limite de cartão**: `CREDIT_CARD` com `creditLimit = 2000`,
  `balance = -480` (fatura `480`) ⇒ `availableLimit = 1520`.
- **Cartão sem limite**: `creditLimit = null` ⇒ `availableLimit` ausente/`null`
  na resposta (FR-004), sem erro.
- **Cartão "adiantado"**: `balance = +50` (positivo) ⇒ fatura `0`,
  `availableLimit = creditLimit` (não soma `50` ao limite).
- **Investimento — saldo manual**: `PATCH { balance: 11200 }` em conta
  `INVESTMENT` sem transações ⇒ saldo recalculado = `11200` (FR-005).
- **Transferência**: `TRANSFER` de `acc_1` (origem) para `acc_2` (destino) com
  `amount = 500` ⇒ saldo de `acc_1` diminui `500`, saldo de `acc_2` aumenta
  `500`, e `dashboardService.getSummary` não muda (FR-011, FR-012,
  US2-AC1/AC2).
- **Transferência inválida**: `accountId === toAccountId` ⇒ erro de validação
  (FR-014, US2-AC3).
- **Conta de outro usuário**: `accountId`/`toAccountId` apontando para conta
  de outro `userId` ⇒ `404`/erro de domínio (RN03).
- **Patrimônio líquido**: 1 `CHECKING` (saldo `3000`) + 1 `SAVINGS` (saldo
  `2000`) + 1 `CREDIT_CARD` (fatura `480`) ⇒ `assets = 5000`,
  `liabilities = 480`, `netWorth = 4520` (FR-007).
- **Conta inativa**: `isActive: false` ⇒ excluída do cálculo de patrimônio
  líquido e do grid principal, mas continua retornada por
  `GET /api/accounts` (FR-019).
- **Guard de exclusão**: conta com `count(transactions) > 0`
  (`accountId`/`toAccountId`) ⇒ `DELETE` retorna `409`; conta sem nenhuma
  transação ⇒ `DELETE` remove a linha (FR-013).

Cenários esperados — `net-worth-snapshot.service.test.ts` (mesmo padrão de
`saving-plan-snapshot.service.test.ts`):

- `upsertForMonth`: cria quando não existe, atualiza `assets`/`liabilities`/
  `netWorth` quando já existe a combinação `[userId, month, year]`.
- `runMonthlySnapshot`: processa todos os `userId` com pelo menos 1 `Account`
  ativa; usuários sem conta ativa não geram snapshot.
- `listHistory`: retorna ordenado por `year` ASC, `month` ASC, filtrado por
  `userId`.

## 2. Subir o ambiente de desenvolvimento

```bash
pnpm dev
```

Acesse `http://localhost:3000/accounts` autenticado com o usuário de teste.

## 3. Cenário ponta a ponta — CRUD de contas + Patrimônio Líquido (US1)

1. Tela `/accounts` sem nenhuma conta ⇒ grid vazio + estado vazio do card
   "Patrimônio Líquido" (sem erro).
2. "Adicionar conta" → criar:
   - "Nubank" (CHECKING, saldo inicial `1000`)
   - "Cartão Nubank" (CREDIT_CARD, limite `2000`, saldo inicial `0`)
   - "Reserva XP" (INVESTMENT, saldo inicial `5000`)
3. Confirmar: 3 cards aparecem com ícone correto por tipo (`Landmark`,
   `CreditCard`, `TrendingUp`), saldo `1000` / `0` / `5000`.
4. Card "Patrimônio Líquido": `assets = 6000`, `liabilities = 0`,
   `netWorth = 6000` (US1-AC3).
5. Editar "Reserva XP" → `balance: 5800` (valorização manual) ⇒ saldo do card
   atualiza para `5800`, patrimônio líquido para `6800` (FR-005).
6. Editar "Cartão Nubank" via lançamento de despesa (passo 4 abaixo) e
   confirmar que `availableLimit` aparece e diminui conforme o gasto
   (US1-AC2).
7. Clicar no card "Nubank" → navega para `/transactions?accountId=acc_id` e
   exibe apenas transações daquela conta (US1-AC4).

## 4. Cenário — lançamento com conta + transferência (US2)

1. Criar uma despesa de `R$ 150,00` na categoria "Alimentação" com conta
   "Nubank" selecionada ⇒ saldo de "Nubank" passa para `850`.
2. Criar uma despesa de `R$ 200,00` na categoria "Compras" com conta "Cartão
   Nubank" ⇒ fatura do cartão passa para `200`, `availableLimit = 1800`.
3. Criar uma transação do tipo "Transferência": origem "Nubank", destino
   "Reserva XP", valor `R$ 300,00`:
   - Saldo "Nubank": `850 − 300 = 550`.
   - Saldo "Reserva XP": `5800 + 300 = 6100`.
   - Dashboard (`/dashboard`): totais de receita/despesa do período **não**
     mudam com a transferência (US2-AC2).
4. Tentar criar transferência com origem = destino ⇒ erro "Conta de origem e
   destino devem ser diferentes" (US2-AC3).
5. Abrir `/transactions?accountId=<id da Nubank>` e
   `/transactions?accountId=<id da Reserva XP>` ⇒ a transferência aparece em
   **ambos** os extratos (US2-AC4), com label "Transferência: Nubank → Reserva
   XP" (ou "Reserva XP ← Nubank" no extrato de destino).

## 5. Cenário — evolução do patrimônio líquido (US3)

1. Sem nenhum `NetWorthSnapshot` gravado ⇒ gráfico em `/accounts` exibe
   estado vazio (placeholder), sem erro (US3-AC2).
2. Disparar o cron manualmente (dia 1 BRT, ou ajustando `now` no teste):

```bash
curl -X POST http://localhost:3000/api/cron/fixed-expenses \
  -H "Authorization: Bearer $CRON_SECRET"
```

3. Verificar `data.netWorthSnapshots.processed >= 1` na resposta.
4. `GET /api/accounts/net-worth/snapshots` retorna ao menos 1 item
   `{ month, year, assets, liabilities, netWorth }`.
5. Repetir após alterar saldos/contas e rodar o cron novamente para o mesmo
   mês ⇒ o snapshot do mês é **atualizado** (upsert), não duplicado
   (`@@unique([userId, month, year])`).
6. Com 2+ snapshots de meses diferentes, o gráfico em `/accounts` exibe a
   evolução em ordem cronológica + o ponto "Atual" calculado em tempo real
   (US3-AC1).

## 6. Compatibilidade com dados existentes

1. Transações criadas antes da feature (sem `accountId`) continuam aparecendo
   normalmente em `/transactions` (sem filtro de conta) e nos totais do
   dashboard/relatórios (spec.md → Assumptions).
2. Essas transações **não** aparecem em nenhum
   `/transactions?accountId=...` até que o usuário as edite e associe a uma
   conta.

## 7. Verificações de isolamento (RN03)

1. Logado como Usuário A, `GET /api/accounts` nunca retorna contas de
   Usuário B.
2. Tentar `PATCH`/`DELETE /api/accounts/[id]` com o `id` de uma conta do
   Usuário B, logado como Usuário A ⇒ `404`.
3. Tentar criar uma `TRANSFER`/transação com `accountId`/`toAccountId` de uma
   conta do Usuário B ⇒ `404`.
