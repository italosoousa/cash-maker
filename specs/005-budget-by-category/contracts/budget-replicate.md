# Contract: `POST /api/budget/replicate`

Replica, em uma única ação, todos os orçamentos definidos no mês
**imediatamente anterior** ao mês/ano informado, para o mês/ano informado —
sem sobrescrever orçamentos já existentes no mês de destino (FR-009).

## Auth

- Requer sessão válida (`auth()`). Sem sessão → `401 { error: "Não autorizado" }`.

## Body

```json
{
  "month": 7,
  "year": 2026
}
```

| Campo   | Tipo     | Obrigatório | Validação (Zod) | Descrição |
|---------|----------|-------------|------------------|-----------|
| `month` | `number` | Sim         | `z.coerce.number().int().min(1).max(12)` | mês de destino |
| `year`  | `number` | Sim         | `z.coerce.number().int().min(2000)`      | ano de destino |

O mês de origem é calculado internamente via `getPreviousMonthYear(month,
year)` (ex.: destino `7/2026` → origem `6/2026`; destino `1/2026` → origem
`12/2025`).

Body inválido → `400 { error: ZodFlattenedError }`.

## Response `200`

### Quando há orçamentos elegíveis para replicar

```json
{
  "data": { "replicated": 2 }
}
```

`replicated` é a quantidade de orçamentos **criados** no mês de destino —
categorias do mês anterior que já possuíam orçamento no mês de destino são
ignoradas (não contam, não são sobrescritas — AC2).

### Quando o mês anterior não possui nenhum orçamento (AC3)

```json
{
  "data": { "replicated": 0 }
}
```

### Quando o mês anterior possui orçamentos, mas todas as categorias já têm orçamento no mês de destino

```json
{
  "data": { "replicated": 0 }
}
```

## Erros

| Status | Causa                              |
|--------|--------------------------------------|
| 401    | Sem sessão autenticada.               |
| 400    | `month`/`year` inválidos.             |
