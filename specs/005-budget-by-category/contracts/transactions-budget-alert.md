# Contract (extensão): `POST /api/transactions` e `PUT /api/transactions/[id]`

Extensão dos endpoints já existentes de criação/edição de transação para
incluir, na resposta, um aviso de orçamento quando aplicável (US2 —
FR-011/FR-012). Não há novos endpoints HTTP para progresso de orçamento — o
`budgetAlert` é calculado internamente via `budgetService.getCategoryProgress`
(ver `research.md` item 6) e embutido na resposta da transação.

## Auth, Body e regras gerais

Sem alterações — seguem o contrato já existente de
`app/api/transactions/route.ts` e `app/api/transactions/[id]/route.ts`
(auth via `auth()`, validação via `transactionSchema`).

## Response `200`/`201` (campo adicional `budgetAlert`)

```json
{
  "data": {
    "id": "txn_99",
    "type": "EXPENSE",
    "amount": 30,
    "description": "Almoço",
    "date": "2026-06-15T12:00:00.000Z",
    "categoryId": "cat_1"
  },
  "budgetAlert": {
    "categoryId": "cat_1",
    "categoryName": "Alimentação",
    "amount": 500,
    "spent": 410,
    "percentage": 82,
    "status": "warning"
  }
}
```

### Quando não há orçamento definido para a categoria/mês, ou `percentage < 80`

```json
{
  "data": { "...": "..." },
  "budgetAlert": null
}
```

### Valores de `budgetAlert.status`

| `percentage`        | `status`    | Toast (Sonner)                                  |
|----------------------|-------------|---------------------------------------------------|
| `>= 80` e `< 100`     | `"warning"` | `toast.warning(...)` — "Orçamento de {categoryName} atingiu {percentage}%" |
| `>= 100`              | `"exceeded"`| `toast.error(...)` — "Orçamento de {categoryName} foi ultrapassado ({percentage}%)" |

### Cálculo do mês/ano de referência

`{ month, year } = currentMonthYearBRT(new Date(transaction.date))` — o
`budgetAlert` reflete o orçamento e o gasto acumulado do **mês da transação**
(em America/Sao_Paulo), não necessariamente o mês corrente do sistema.

## Erros

Sem alterações em relação ao contrato existente de
`POST /api/transactions` / `PUT /api/transactions/[id]`. O cálculo de
`budgetAlert` nunca falha a requisição — em caso de erro inesperado no
cálculo do progresso, `budgetAlert` é `null` e a transação é salva
normalmente.
