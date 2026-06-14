# Contract: `GET /api/reports/trend`

Retorna a série temporal de receitas, despesas e saldo dos últimos N meses
(usada pelos gráficos de barras e de linha — FR-005/FR-006).

## Auth

- Requer sessão válida (`auth()`). Sem sessão → `401 { error: "Não autorizado" }`.

## Query Params

| Param    | Tipo     | Obrigatório | Default | Validação (Zod)                              |
|----------|----------|-------------|----------|------------------------------------------------|
| `months` | `number` | Não         | `6`      | `z.coerce.number().int().min(1).max(24).default(6)` |

O intervalo termina no mês/ano atual (BRT) e inclui os `months - 1` meses
anteriores, em ordem cronológica ascendente.

Parâmetro inválido → `400 { error: ZodFlattenedError }`.

## Response `200`

```json
{
  "data": [
    { "month": 1, "year": 2026, "label": "Jan/26", "income": 4800, "expense": 3500, "balance": 1300 },
    { "month": 2, "year": 2026, "label": "Fev/26", "income": 0,    "expense": 0,    "balance": 0 },
    { "month": 3, "year": 2026, "label": "Mar/26", "income": 5200, "expense": 4100, "balance": 1100 },
    { "month": 4, "year": 2026, "label": "Abr/26", "income": 5200, "expense": 3900, "balance": 1300 },
    { "month": 5, "year": 2026, "label": "Mai/26", "income": 4800, "expense": 3500, "balance": 1300 },
    { "month": 6, "year": 2026, "label": "Jun/26", "income": 5000, "expense": 3200, "balance": 1800 }
  ]
}
```

- Sempre retorna exatamente `months` itens, mesmo que alguns meses não
  tenham nenhuma transação (Edge Case da User Story 2 — meses sem dados
  aparecem com `income`/`expense`/`balance` zerados, mantendo a sequência
  cronológica).
- Cada item considera apenas transações do usuário autenticado, com
  `deletedAt: null` (RN01/RN02).

## Erros

| Status | Causa                          |
|--------|--------------------------------|
| 401    | Sem sessão autenticada.         |
| 400    | `months` inválido (fora de 1–24).|
