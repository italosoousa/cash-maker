# Contract: `GET /api/reports/monthly`

Retorna o relatório agregado de um mês/ano específico, com comparativo
opcional contra o mês anterior.

## Auth

- Requer sessão válida (`auth()`). Sem sessão → `401 { error: "Não autorizado" }`.

## Query Params

| Param     | Tipo                 | Obrigatório | Default        | Validação (Zod)                          |
|-----------|----------------------|-------------|-----------------|--------------------------------------------|
| `month`   | `number` (1–12)      | Não         | mês atual (BRT) | `z.coerce.number().int().min(1).max(12)`   |
| `year`    | `number`             | Não         | ano atual (BRT) | `z.coerce.number().int().min(2000).max(2100)` |
| `compare` | `boolean`            | Não         | `false`         | `z.coerce.boolean()` — aceita `"true"`/`"false"` |

Parâmetros inválidos → `400 { error: ZodFlattenedError }`.

## Response `200`

```json
{
  "data": {
    "month": 6,
    "year": 2026,
    "totalIncome":  { "value": 5000, "previousValue": 4800, "change": 4.17 },
    "totalExpense": { "value": 3200, "previousValue": 3500, "change": -8.57 },
    "balance":      { "value": 1800, "previousValue": 1300, "change": 38.46 },
    "savingsRate":  { "value": 36,   "previousValue": 27.08, "change": 32.94 },
    "topCategories": [
      {
        "categoryId": "cat_1",
        "name": "Alimentação",
        "icon": "Utensils",
        "color": "#7C8CF8",
        "total": 1200,
        "percentage": 37,
        "transactionCount": 14,
        "averageTicket": 85.71
      }
    ],
    "topExpenses": [
      {
        "id": "txn_1",
        "description": "Aluguel",
        "amount": 1500,
        "date": "2026-06-05T00:00:00.000Z",
        "categoryName": "Moradia",
        "categoryColor": "#52B788"
      }
    ],
    "isEmpty": false
  }
}
```

### Quando `compare=false` (ou ausente)

`previousValue` e `change` de `totalIncome`, `totalExpense`, `balance` e
`savingsRate` são `null`.

### Quando `totalIncome.value === 0`

`savingsRate` é `null` (objeto inteiro, não apenas `value`) — ver
`data-model.md` § MonthlyReport e `research.md` § 4.

### Quando não há transações no período

```json
{
  "data": {
    "month": 6,
    "year": 2026,
    "totalIncome":  { "value": 0, "previousValue": null, "change": null },
    "totalExpense": { "value": 0, "previousValue": null, "change": null },
    "balance":      { "value": 0, "previousValue": null, "change": null },
    "savingsRate":  null,
    "topCategories": [],
    "topExpenses": [],
    "isEmpty": true
  }
}
```

## Erros

| Status | Causa                                  |
|--------|------------------------------------------|
| 401    | Sem sessão autenticada.                   |
| 400    | `month`/`year`/`compare` inválidos.       |
