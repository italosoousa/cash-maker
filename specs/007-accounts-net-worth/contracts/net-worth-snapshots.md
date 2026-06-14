# Contracts: Evolução do Patrimônio Líquido (Snapshots)

## GET /api/accounts/net-worth/snapshots (NOVO)

Retorna o histórico de snapshots mensais do patrimônio líquido do usuário,
ordenado cronologicamente (US3).

### Autenticação

- Requer sessão válida (`auth()`). Sem sessão → `401 { error: "Não autorizado" }`.

### Autorização

- Filtra exclusivamente por `userId` da sessão (RN03) — não há recurso `[id]`
  a validar.

### Request

```
GET /api/accounts/net-worth/snapshots
```

Sem query params, sem body.

### Response 200

```json
{
  "data": [
    { "month": 1, "year": 2026, "assets": 12000.00, "liabilities": 300.00, "netWorth": 11700.00 },
    { "month": 2, "year": 2026, "assets": 12500.00, "liabilities": 480.00, "netWorth": 12020.00 }
  ]
}
```

- `data`: array ordenado por `year` ASC, depois `month` ASC.
- `assets`, `liabilities`, `netWorth`: números (convertidos de `Decimal`),
  mesmo padrão de serialização usado em `GET /api/accounts`.
- Array vazio (`"data": []`) quando o usuário ainda não possui nenhum
  snapshot gravado — o cliente exibe o estado vazio definido em US3-AC2,
  combinando apenas o ponto "Atual" (calculado a partir de
  `GET /api/accounts`).

### Erros

| Status | Condição |
|---|---|
| 401 | Sem sessão autenticada |
| 500 | Erro inesperado |

---

## Efeito colateral: extensão do cron `/api/cron/fixed-expenses`

Nenhuma mudança de contrato (request/response) do cron existente — apenas um
novo efeito colateral, no mesmo bloco `if (day === 1)` (BRT) que já executa
`savingPlanSnapshotService.runMonthlySnapshot()`:

```ts
if (day === 1) {
  // ...savingPlanSnapshots (existente)...

  const netWorthResult = await netWorthSnapshotService.runMonthlySnapshot(now)
  data.netWorthSnapshots = netWorthResult
}
```

`runMonthlySnapshot(now)`:

1. Busca todos os `userId` distintos com pelo menos uma `Account
   { isActive: true }`.
2. Para cada `userId`, calcula `{ assets, liabilities, netWorth }` (fórmula em
   `data-model.md`, FR-007) sobre as contas ativas daquele usuário.
3. `upsert` em `NetWorthSnapshot` por `[userId, month, year]` (mês/ano em
   `America/Sao_Paulo`, FR-015).
4. Retorna `{ processed, errors, total }` — mesmo formato de
   `savingPlanSnapshotService.runMonthlySnapshot`, logado pelo cron.

Usuários sem nenhuma `Account` ativa não geram snapshot naquele mês (sem
linha "zerada" — evita poluir o histórico de quem ainda não adotou a
feature).
