# Quickstart — Módulo de Relatórios

Guia de validação manual e automatizada do módulo de relatórios
(`/reports`). Pressupõe a feature já implementada conforme `plan.md`,
`data-model.md` e `contracts/`.

## Pré-requisitos

- Dependências instaladas: `pnpm install`
- Banco configurado (`.env.local` com `DATABASE_URL`) e migrations aplicadas:
  `npx prisma generate`
- Pelo menos um usuário de teste com transações em **mais de um mês**
  (idealmente o mês atual e o mês anterior, com receitas e despesas em
  categorias diferentes). Use os scripts existentes se necessário:

```bash
pnpm seed:users
pnpm seed:transactions
```

## 1. Testes automatizados do service (mocks de Prisma)

```bash
pnpm test services/report.service.test.ts
```

Cenários esperados (ver `data-model.md` e `research.md`):

- Soma correta de receitas/despesas/saldo por mês/ano.
- `savingsRate` calculado corretamente e `null` quando `totalIncome === 0`.
- Comparativo com período anterior: `change` correto e `null` quando
  `previousValue === 0`.
- `topCategories` ordenado por `total` desc, com `percentage` e
  `averageTicket` corretos.
- `topExpenses` limitado a 5 itens, ordenado por `amount` desc.
- `trend`: sempre retorna `months` pontos, em ordem cronológica, meses sem
  transação com valores zerados.
- `exportTransactions`: linhas CSV corretas (separador `;`, BOM, formatação
  de data/valor/tipo/origem), e CSV só com cabeçalho quando não há
  transações.
- Soft delete (RN02) e isolamento por `userId` (RN01) respeitados em todas as
  agregações.

## 2. Subir o ambiente de desenvolvimento

```bash
pnpm dev
```

Acesse `http://localhost:3000/reports` autenticado com o usuário de teste.

## 3. Validação da visão mensal (User Story 1)

1. A página carrega com o mês/ano atuais selecionados.
2. Os 4 cards (Receitas, Despesas, Saldo, Taxa de Economia) exibem valores
   coerentes com os dados seedados.
3. A tabela de categorias lista cada categoria com total, percentual, número
   de transações e ticket médio — percentuais somam ~100%.
4. A seção "Maiores Despesas" lista no máximo 5 itens, em ordem decrescente
   de valor.
5. Troque o mês/ano no seletor — todos os blocos atualizam com indicador de
   carregamento visível durante o fetch.
6. Selecione um período sem transações — cards zerados, tabela e lista
   vazias com mensagem de estado vazio, sem erros no console.

## 4. Validação dos gráficos de tendência (User Story 2)

1. O gráfico de barras mostra receitas vs. despesas dos últimos 6 meses, em
   ordem cronológica (mais antigo à esquerda).
2. O gráfico de linha mostra a evolução do saldo no mesmo intervalo.
3. Se algum dos últimos 6 meses não tiver transações, ele aparece com
   valores zerados, sem quebrar a sequência do eixo X.

## 5. Validação da exportação CSV (User Story 3)

1. Com um período que tenha transações, clique em "Exportar CSV".
2. Confirme que o download inicia imediatamente (sem abrir nova aba) e que
   o nome do arquivo é `cashmaker_MM-AAAA.csv` correspondente ao período.
3. Abra o arquivo no Excel/Google Sheets configurado para pt-BR — colunas
   `Data;Descrição;Categoria;Tipo;Valor;Origem` devem estar corretas,
   acentos legíveis, valores com `,` decimal.
4. Repita em um período sem transações — o arquivo deve conter apenas a
   linha de cabeçalho.

## 6. Validação do comparativo (User Story 4)

1. Ative "Comparar com período anterior" em um mês com dados também no mês
   anterior.
2. Cada card passa a exibir a variação percentual com indicação visual de
   melhora (mais receita/saldo/taxa de economia, ou menos despesa) ou piora.
3. Em um indicador cujo período anterior é zero/sem dados, a variação exibe
   "sem comparação" em vez de uma porcentagem.
4. Desative a comparação — cards voltam a exibir apenas os valores do
   período atual.

## 7. Isolamento e segurança (RN01, RN03)

1. Faça logout e tente acessar `/api/reports/monthly` diretamente — deve
   retornar `401`.
2. Com dois usuários de teste com dados diferentes, confirme que os
   relatórios de um nunca exibem totais/categorias/transações do outro.
