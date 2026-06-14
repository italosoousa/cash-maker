# Contract: `POST /api/budget`

Cria ou atualiza o orçamento de uma categoria para um mês/ano específico
(FR-006, FR-010, FR-014). Como cada combinação `userId + categoryId + month +
year` tem no máximo um registro, esta rota faz **upsert**.

## Auth

- Requer sessão válida (`auth()`). Sem sessão → `401 { error: "Não autorizado" }`.

## Body

```json
{
  "categoryId": "cat_1",
  "amount": 500,
  "month": 6,
  "year": 2026
}
```

| Campo        | Tipo     | Obrigatório | Validação (Zod) |
|--------------|----------|-------------|------------------|
| `categoryId` | `string` | Sim         | `z.string().min(1)` — deve pertencer ao usuário autenticado |
| `amount`     | `number` | Sim         | `z.coerce.number().positive().max(999999.99)` (FR-010) |
| `month`      | `number` | Sim         | `z.coerce.number().int().min(1).max(12)` |
| `year`       | `number` | Sim         | `z.coerce.number().int().min(2000)` |

Body inválido → `400 { error: ZodFlattenedError }`.

## Response `200`

```json
{
  "data": {
    "budgetId": "bgt_1",
    "categoryId": "cat_1",
    "amount": 500,
    "month": 6,
    "year": 2026
  }
}
```

## Erros

| Status | Causa                                                          |
|--------|------------------------------------------------------------------|
| 401    | Sem sessão autenticada.                                           |
| 400    | Corpo inválido (`amount` <= 0, > 999999.99, `month`/`year` fora do intervalo, `categoryId` ausente). |
| 404    | `categoryId` não existe ou não pertence ao usuário (RN03).        |
