# Quickstart — Orçamento por Categoria (Budget)

Guia de validação manual e automatizada da feature de orçamento (`/budget`).
Pressupõe a feature já implementada conforme `plan.md`, `data-model.md` e
`contracts/`.

## Pré-requisitos

- Dependências instaladas: `pnpm install`
- Banco configurado (`.env.local` com `DATABASE_URL`) e migration aplicada:

```bash
npx prisma migrate dev --name add_budget
npx prisma generate
```

- Um usuário de teste com transações de despesa em pelo menos 2 categorias
  no mês atual e no mês anterior (use os seeds existentes se necessário):

```bash
pnpm seed:users
pnpm seed:transactions
```

## 1. Testes automatizados do service (mocks de Prisma)

```bash
pnpm test services/budget.service.test.ts
```

Cenários esperados (ver `data-model.md` e `research.md`):

- `getOverview`: categorias com orçamento aparecem em `budgeted` com
  `spent`, `percentage`, `remaining` e `status` corretos; categorias sem
  orçamento mas com gasto aparecem em `noBudget`; `summary.totalBudgeted` e
  `summary.totalSpent` corretos.
- `status`: `'ok'` (<80%), `'warning'` (80–99%), `'exceeded'` (>=100%).
- Transações soft-deleted (`deletedAt != null`) não contam para `spent`.
- `upsert`: cria quando não existe, atualiza `amount` quando já existe
  (mesma combinação `userId/categoryId/month/year`).
- `delete`: remove o orçamento; categoria volta a aparecer em `noBudget` (se
  tiver gasto) na próxima chamada a `getOverview`.
- `replicatePrevious`: cria orçamentos das categorias do mês anterior que
  ainda não têm orçamento no mês de destino; não sobrescreve orçamentos já
  existentes; retorna `{ replicated: 0 }` quando o mês anterior não tem
  orçamentos.
- `getCategoryProgress`: retorna `null` quando não há orçamento para a
  categoria/mês, ou objeto com `status: 'warning' | 'exceeded'` quando
  `percentage >= 80`.
- Validação (`lib/validations/budget.ts`): `amount <= 0` ou `> 999999.99`
  rejeitados; `month`/`year` fora do intervalo rejeitados.
- Isolamento por `userId` (RN03) respeitado em todas as queries.

## 2. Subir o ambiente de desenvolvimento

```bash
pnpm dev
```

Acesse `http://localhost:3000/budget` autenticado com o usuário de teste.

## 3. Validação — Definir e acompanhar orçamento (User Story 1)

1. A página carrega com o mês/ano atuais selecionados (seletor no topo).
2. Categorias sem orçamento e com gasto no período aparecem na seção "Sem
   orçamento", exibindo apenas o gasto real.
3. Clique em "Definir orçamento" em uma categoria da seção "Sem orçamento",
   informe um valor e confirme.
4. A categoria passa a aparecer na seção principal com: limite, gasto real,
   percentual utilizado, valor restante e barra de progresso — e some da
   seção "Sem orçamento".
5. Abra novamente o modal de orçamento dessa categoria — o campo de valor
   vem pré-preenchido com o valor definido, e existe a opção "Remover
   orçamento".
6. Troque o seletor de mês/ano para um mês com transações diferentes — todos
   os cards (orçados, sem orçamento, resumo geral) recalculam para o novo
   período.
7. Troque para um mês futuro sem transações nem orçamentos — todas as
   seções ficam vazias/zeradas, sem erros no console.

## 4. Validação — Alertas de limite (User Story 2)

1. Defina um orçamento de R$ 500,00 para "Alimentação" no mês atual.
2. Registre uma despesa nessa categoria que totalize 82% do limite (ex.: já
   há R$ 380,00 gasto, lance R$ 30,00 → R$ 410,00).
3. Ao salvar a transação, um aviso (`toast.warning`) informa que o orçamento
   da categoria atingiu ~82%.
4. Registre outra despesa que totalize mais de 100% do limite (ex.: mais R$
   100,00 → R$ 510,00 = 102%).
5. Ao salvar, um alerta (`toast.error`) informa que o orçamento foi
   ultrapassado.
6. Registre uma despesa em uma categoria **sem** orçamento definido — nenhum
   aviso de orçamento é exibido.
7. Acesse `/budget` — a barra de progresso da categoria "Alimentação" está
   na cor de "ultrapassado" (`var(--status-expense)`), consistente com o
   alerta exibido na tela de transações.

## 5. Validação — Replicar orçamento do mês anterior (User Story 3)

1. No mês atual, defina orçamentos para 3 categorias.
2. Navegue para o mês seguinte (sem orçamentos definidos).
3. Clique em "Replicar orçamento do mês anterior".
4. As mesmas 3 categorias passam a ter orçamento no mês atual, com os mesmos
   valores do mês anterior.
5. Antes de replicar novamente, defina manualmente um valor diferente para
   uma dessas categorias no mês atual (ex.: "Transporte").
6. Clique em "Replicar orçamento do mês anterior" de novo — o orçamento de
   "Transporte" permanece com o valor definido manualmente (não é
   sobrescrito); as demais categorias (já replicadas) também não duplicam.
7. Navegue para um mês cujo mês anterior não tem nenhum orçamento definido e
   clique em "Replicar" — o sistema informa que não há orçamentos para
   replicar, e nenhuma alteração ocorre.

## 6. Isolamento e segurança (RN01, RN03)

1. Faça logout e tente acessar `/api/budget?month=6&year=2026` diretamente —
   deve retornar `401`.
2. Com dois usuários de teste com orçamentos diferentes, confirme que a tela
   `/budget` de um nunca exibe orçamentos, categorias ou gastos do outro.
3. Tente remover (`DELETE /api/budget/[id]`) um orçamento usando o `id` de
   outro usuário (via DevTools) — deve retornar `404`.
