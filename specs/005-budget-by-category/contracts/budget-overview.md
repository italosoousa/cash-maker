# Contract: `GET /api/budget`

Retorna a visão geral de orçamentos do usuário para um mês/ano específico:
categorias com orçamento definido (com progresso calculado), categorias sem
orçamento (com gasto real) e um resumo geral do período.

## Auth

- Requer sessão válida (`auth()`). Sem sessão → `401 { error: "Não autorizado" }`.

## Query Params

| Param   | Tipo            | Obrigatório | Default          | Validação (Zod) |
|---------|-----------------|-------------|-------------------|------------------|
| `month` | `number` (1–12) | Não         | mês atual (BRT)   | `z.coerce.number().int().min(1).max(12)` |
| `year`  | `number`        | Não         | ano atual (BRT)   | `z.coerce.number().int().min(2000)` |

Parâmetros inválidos → `400 { error: ZodFlattenedError }`.

## Response `200`

```json
{
  "data": {
    "month": 6,
    "year": 2026,
    "budgeted": [
      {
        "budgetId": "bgt_1",
        "categoryId": "cat_1",
        "categoryName": "Alimentação",
        "categoryIcon": "Utensils",
        "categoryColor": "#7C8CF8",
        "amount": 500,
        "spent": 410,
        "percentage": 82,
        "remaining": 90,
        "status": "warning"
      },
      {
        "budgetId": "bgt_2",
        "categoryId": "cat_2",
        "categoryName": "Transporte",
        "categoryIcon": "Car",
        "categoryColor": "#52B788",
        "amount": 300,
        "spent": 320,
        "percentage": 107,
        "remaining": -20,
        "status": "exceeded"
      }
    ],
    "noBudget": [
      {
        "categoryId": "cat_3",
        "categoryName": "Lazer",
        "categoryIcon": "Gamepad2",
        "categoryColor": "#F2CC8F",
        "spent": 120
      }
    ],
    "summary": {
      "totalBudgeted": 800,
      "totalSpent": 850
    }
  }
}
```

### Estados de `status` por item de `budgeted`

| `percentage`      | `status`   | Cor (CSS variable)        |
|--------------------|------------|----------------------------|
| `< 80`             | `ok`       | `var(--status-income)`     |
| `>= 80` e `< 100`  | `warning`  | `var(--status-warn)`       |
| `>= 100`           | `exceeded` | `var(--status-expense)`    |

### Quando não há orçamentos nem transações no período

```json
{
  "data": {
    "month": 6,
    "year": 2026,
    "budgeted": [],
    "noBudget": [],
    "summary": { "totalBudgeted": 0, "totalSpent": 0 }
  }
}
```

> Nota: categorias sem orçamento e **sem nenhuma transação** no período não
> aparecem em `noBudget` (apenas categorias com `spent > 0` ou que o usuário
> tenha utilizado). Categorias sem orçamento e sem transações ficam
> implícitas — disponíveis para orçamento via `POST /api/budget`, mas não
> poluem a seção "Sem orçamento" com itens zerados.

## Erros

| Status | Causa                                  |
|--------|------------------------------------------|
| 401    | Sem sessão autenticada.                   |
| 400    | `month`/`year` inválidos.                 |
