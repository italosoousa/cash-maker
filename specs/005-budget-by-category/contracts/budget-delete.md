# Contract: `DELETE /api/budget/[id]`

Remove o orçamento de uma categoria para o mês/ano ao qual ele pertence
(FR-006). Não afeta as transações já registradas — a categoria volta a
aparecer na seção "Sem orçamento" do período correspondente.

## Auth

- Requer sessão válida (`auth()`). Sem sessão → `401 { error: "Não autorizado" }`.

## Path Params

| Param | Tipo     | Descrição                  |
|-------|----------|------------------------------|
| `id`  | `string` | id do `Budget` a ser removido |

## Response `200`

```json
{
  "data": { "id": "bgt_1" }
}
```

## Erros

| Status | Causa                                                       |
|--------|-----------------------------------------------------------------|
| 401    | Sem sessão autenticada.                                          |
| 404    | Orçamento não encontrado ou não pertence ao usuário (RN03).      |
