# Contract: `GET /api/reports/export`

Retorna um arquivo CSV (UTF-8 com BOM) com todas as transações do período
selecionado, para download direto pelo navegador (FR-007 a FR-009, User
Story 3).

## Auth

- Requer sessão válida (`auth()`). Sem sessão → `401 { error: "Não autorizado" }`.

## Query Params

| Param    | Tipo                | Obrigatório | Default | Validação (Zod)                                |
|----------|----------------------|-------------|----------|---------------------------------------------------|
| `format` | `"csv"`              | Não         | `"csv"`  | `z.enum(['csv']).default('csv')` — reservado para formatos futuros (PDF é fora de escopo) |
| `month`  | `number` (1–12)      | Não         | mês atual (BRT) | `z.coerce.number().int().min(1).max(12)` |
| `year`   | `number`             | Não         | ano atual (BRT) | `z.coerce.number().int().min(2000).max(2100)` |

Parâmetros inválidos → `400 { error: ZodFlattenedError }`.

## Response `200`

- **Headers**:
  - `Content-Type: text/csv; charset=utf-8`
  - `Content-Disposition: attachment; filename="cashmaker_MM-AAAA.csv"`
    (ex.: `cashmaker_06-2026.csv` para junho/2026)
- **Body**: string CSV prefixada com BOM (`﻿`), separador `;`, colunas
  conforme `data-model.md` § ExportRow:

```csv
﻿Data;Descrição;Categoria;Tipo;Valor;Origem
01/06/2026;Salário;Outros;Receita;5000,00;Manual
05/06/2026;Aluguel;Moradia;Despesa;1500,00;Automático
```

- Transações ordenadas por `date` ascendente.
- Apenas transações do usuário autenticado, com `deletedAt: null`
  (RN01/RN02) — transações excluídas (soft delete) nunca aparecem no export.
- Quando não há transações no período, o body contém apenas a linha de
  cabeçalho (Acceptance Scenario 3 da User Story 3).

## Erros

| Status | Causa                                  |
|--------|--------------------------------------------|
| 401    | Sem sessão autenticada.                     |
| 400    | `month`/`year`/`format` inválidos.          |
