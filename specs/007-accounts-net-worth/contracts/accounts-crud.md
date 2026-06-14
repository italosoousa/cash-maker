# Contracts: CRUD de Contas + Patrimônio Líquido

## GET /api/accounts (NOVO)

Lista as contas do usuário com saldo calculado em tempo real e o resumo de
patrimônio líquido (US1).

### Autenticação

- Requer sessão válida (`auth()`). Sem sessão → `401 { error: "Não autorizado" }`.

### Request

```
GET /api/accounts
```

Sem query params.

### Response 200

```json
{
  "data": {
    "accounts": [
      {
        "id": "acc_1",
        "name": "Nubank",
        "type": "CHECKING",
        "color": "#7C8CF8",
        "isActive": true,
        "balance": 3200.55,
        "creditLimit": null,
        "availableLimit": null
      },
      {
        "id": "acc_2",
        "name": "Cartão Nubank",
        "type": "CREDIT_CARD",
        "color": "#E07A5F",
        "isActive": true,
        "balance": -480.00,
        "creditLimit": 2000,
        "availableLimit": 1520.00
      },
      {
        "id": "acc_3",
        "name": "Carteira XP",
        "type": "INVESTMENT",
        "color": "#52B788",
        "isActive": true,
        "balance": 10500.00,
        "creditLimit": null,
        "availableLimit": null
      }
    ],
    "netWorth": {
      "assets": 13700.55,
      "liabilities": 480.00,
      "netWorth": 13220.55
    }
  }
}
```

- `accounts`: todas as contas do usuário, **inclusive `isActive: false`**
  (a UI decide se exibe contas inativas em uma seção separada; o grid
  principal — FR-006 — mostra apenas `isActive: true`).
- `balance`: saldo calculado pela fórmula em `data-model.md` (saldo-base +
  transações). Para `CREDIT_CARD`, pode ser negativo (fatura em aberto) ou
  positivo (cartão "adiantado").
- `creditLimit`: `null` se não cadastrado (apenas relevante para
  `CREDIT_CARD`).
- `availableLimit`: **omitido (`null`)** quando `creditLimit` é `null`
  (FR-004); caso contrário `creditLimit − max(0, −balance)`. Sempre `null`
  para tipos != `CREDIT_CARD`.
- `netWorth`: calculado apenas sobre contas com `isActive: true`, conforme
  fórmula em `data-model.md` (FR-007).

### Erros

| Status | Condição |
|---|---|
| 401 | Sem sessão autenticada |
| 500 | Erro inesperado |

---

## POST /api/accounts (NOVO)

Cria uma nova conta financeira (US1-AC1).

### Autenticação

- Requer sessão válida. Sem sessão → `401`.

### Request Body

```json
{
  "name": "Nubank",
  "type": "CHECKING",
  "balance": 1500.00,
  "creditLimit": null,
  "color": "#7C8CF8"
}
```

| Campo | Tipo | Obrigatório | Validação |
|---|---|---|---|
| `name` | `string` | Sim | 1–80 caracteres |
| `type` | `'CHECKING' \| 'SAVINGS' \| 'CREDIT_CARD' \| 'WALLET' \| 'INVESTMENT'` | Sim | enum `AccountType` |
| `balance` | `number` | Não (default `0`) | qualquer número (positivo, negativo ou zero — uma conta pode começar "devendo") |
| `creditLimit` | `number \| null` | Não | `>= 0` quando informado |
| `color` | `string \| null` | Não | formato hex `#RRGGBB` |

Corpo inválido → `400 { error: ZodFlattenedError }`.

### Response 201

```json
{ "data": { "id": "acc_1", "name": "Nubank", "type": "CHECKING", "balance": 1500.00, "creditLimit": null, "color": "#7C8CF8", "isActive": true } }
```

### Erros

| Status | Condição |
|---|---|
| 400 | Payload inválido (Zod) |
| 401 | Sem sessão autenticada |
| 500 | Erro inesperado |

---

## PATCH /api/accounts/[id] (NOVO)

Edita uma conta existente — nome, tipo¹, saldo (saldo inicial ou atualização
manual de Investimento — FR-005), limite de crédito, cor, ou
ativa/desativa (FR-019).

¹ A UI permite editar `type`, mas trocar o tipo de uma conta com transações
vinculadas não recalcula nada — é responsabilidade do usuário escolher o tipo
correto na criação.

### Autenticação e Autorização

- Requer sessão válida → `401` se ausente.
- A conta `[id]` deve pertencer ao usuário da sessão → `404` caso contrário.

### Request Body (todos os campos opcionais — partial update)

```json
{ "balance": 11200.00 }
```

```json
{ "isActive": false }
```

| Campo | Tipo | Validação |
|---|---|---|
| `name` | `string` | 1–80 caracteres |
| `type` | `AccountType` | enum |
| `balance` | `number` | qualquer número |
| `creditLimit` | `number \| null` | `>= 0` quando informado |
| `color` | `string \| null` | formato hex |
| `isActive` | `boolean` | — |

### Response 200

```json
{ "data": { "id": "acc_3", "name": "Carteira XP", "type": "INVESTMENT", "balance": 11200.00, "creditLimit": null, "color": "#52B788", "isActive": true } }
```

### Erros

| Status | Condição |
|---|---|
| 400 | Payload inválido (Zod) |
| 401 | Sem sessão autenticada |
| 404 | Conta não existe ou não pertence ao usuário da sessão |
| 500 | Erro inesperado |

---

## DELETE /api/accounts/[id] (NOVO)

Exclui permanentemente uma conta **sem transações vinculadas**. Se a conta
possuir qualquer transação (`accountId` ou `toAccountId` apontando para ela,
inclusive soft-deleted), a exclusão é rejeitada — o cliente deve usar
`PATCH { isActive: false }` para desativar (FR-013).

### Autenticação e Autorização

- Requer sessão válida → `401` se ausente.
- A conta `[id]` deve pertencer ao usuário da sessão → `404` caso contrário.

### Request

```
DELETE /api/accounts/:id
```

### Response 200

```json
{ "data": { "id": "acc_1" } }
```

### Erros

| Status | Condição |
|---|---|
| 401 | Sem sessão autenticada |
| 404 | Conta não existe ou não pertence ao usuário da sessão |
| 409 | Conta possui transações vinculadas (`{ "error": "Conta possui transações vinculadas. Desative-a em vez de excluir." }`) — cliente deve oferecer `PATCH { isActive: false }` |
| 500 | Erro inesperado |
