# Contracts: Transferência entre Contas (extensão de `/api/transactions`)

Esta feature **não cria novas rotas de transação** — estende os endpoints
existentes `POST /api/transactions`, `PATCH /api/transactions/[id]` e
`GET /api/transactions` para suportar `type: "TRANSFER"` e a associação
opcional de uma conta a `INCOME`/`EXPENSE` (FR-002, FR-010, FR-011, FR-014).

## POST /api/transactions e PATCH /api/transactions/[id] (MODIFICADO)

### Novo valor de `type`

`type` passa a aceitar `'INCOME' | 'EXPENSE' | 'TRANSFER'`.

### Request Body — `INCOME` / `EXPENSE` (campo novo: `accountId`)

```json
{
  "type": "EXPENSE",
  "amount": 89.90,
  "description": "Supermercado",
  "date": "2026-06-14T12:00:00.000Z",
  "categoryId": "cat_alimentacao",
  "accountId": "acc_1",
  "notes": null
}
```

| Campo | Mudança |
|---|---|
| `categoryId` | continua obrigatório para `INCOME`/`EXPENSE` |
| `accountId` | **novo**, opcional (`string \| null`). Quando informado, deve pertencer a uma `Account` do usuário da sessão → `404` se não pertencer. Quando ausente/`null`, a transação não aparece em nenhum extrato de conta (compatibilidade — FR-002) |
| `toAccountId` | deve estar ausente/`null` — presença é erro de validação (`400`) |

### Request Body — `TRANSFER` (novo)

```json
{
  "type": "TRANSFER",
  "amount": 500.00,
  "description": "Transferência para Poupança",
  "date": "2026-06-14T12:00:00.000Z",
  "accountId": "acc_1",
  "toAccountId": "acc_2",
  "notes": null
}
```

| Campo | Regra |
|---|---|
| `type` | `"TRANSFER"` |
| `amount` | obrigatório, positivo (mesma validação de `INCOME`/`EXPENSE`) |
| `description` | obrigatório (1–200 caracteres, mesma validação existente) |
| `date` | obrigatório |
| `categoryId` | **deve estar ausente/`null`** — presença é erro de validação (`400`) |
| `accountId` | **obrigatório** — conta de origem, deve pertencer ao usuário da sessão |
| `toAccountId` | **obrigatório** — conta de destino, deve pertencer ao usuário da sessão, e **diferente** de `accountId` (FR-014) |
| `notes` | opcional |

### Validações específicas de `TRANSFER` (Zod `.refine()` + service)

| Erro | Status | Mensagem |
|---|---|---|
| `categoryId` presente em `TRANSFER` | 400 | "Transferências não possuem categoria" |
| `accountId` ou `toAccountId` ausente em `TRANSFER` | 400 | "Selecione a conta de origem e a conta de destino" |
| `accountId === toAccountId` | 400 | "Conta de origem e destino devem ser diferentes" (FR-014) |
| `accountId`/`toAccountId` não pertence ao usuário da sessão | 404 | "Conta não encontrada" |

### Response 200/201 (inalterado na forma)

```json
{ "data": { "transaction": { "id": "tx_1", "type": "TRANSFER", "amount": 500, "accountId": "acc_1", "toAccountId": "acc_2", "categoryId": null, "category": null, "...": "..." }, "budgetAlert": null } }
```

- `budgetAlert` é sempre `null` para `TRANSFER` (a verificação de orçamento em
  `transaction.service.ts` só roda para `type === 'EXPENSE'`, sem mudança
  necessária).

### Efeito no saldo (sem mudança de contrato, apenas comportamento)

- Ao criar uma `TRANSFER`, o saldo de `accountId` diminui em `amount` e o
  saldo de `toAccountId` aumenta em `amount` — automaticamente, pois ambos
  são derivados em tempo real pela fórmula em `data-model.md` (nenhuma
  escrita adicional é necessária).
- Ao editar (`PATCH`) ou excluir (soft delete) uma `TRANSFER`, os saldos das
  duas contas são recalculados automaticamente na próxima leitura, pelo mesmo
  motivo.

---

## GET /api/transactions (MODIFICADO — novo filtro `accountId`)

Suporta um novo query param opcional `accountId`, usado pelo extrato por
conta (FR-009, US1-AC4).

| Param | Tipo | Obrigatório | Validação |
|---|---|---|---|
| `accountId` | `string` | Não | `z.string().optional()` |

Quando `accountId` é informado, o `where` passa a incluir:

```ts
OR: [{ accountId }, { toAccountId }]
```

— de forma que transferências aparecem no extrato de **ambas** as contas
envolvidas (origem e destino), identificadas pelo `type: "TRANSFER"` e pelos
campos `accountId`/`toAccountId`/`account`/`toAccount` (nomes das contas)
incluídos na resposta para a UI renderizar "Transferência: Conta A → Conta
B".

`totalIncome`/`totalExpense` retornados pela rota (já existentes) continuam
ignorando `TRANSFER` (ver `research.md` item 3) — ao filtrar por conta, esses
totais passam a refletir apenas receitas/despesas daquela conta específica.

### Erros

Sem mudanças — mesmos códigos já existentes (`401`, `400` para filtros
inválidos).
