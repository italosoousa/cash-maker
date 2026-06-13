# Data Model: Status de Disponibilidade dos Bancos na Importação

Esta feature não introduz nenhuma tabela, migration ou modelo Prisma. A
única "entidade" é uma configuração estática em TypeScript, descrita abaixo
para referência da implementação.

## BankConfig (`lib/importar/banks.config.ts`)

Representa a entidade **Banco** descrita em `spec.md` → Key Entities.

| Campo | Tipo | Notas |
|---|---|---|
| `id` | `string` | Identificador estável usado em toda a aplicação (já existe hoje, ex.: `'nubank'`, `'banco-do-brasil'`). É o mesmo valor enviado como `bank` para `POST /api/importar/preview`. |
| `name` | `string` | Nome de exibição (ex.: "Nubank", "Banco do Brasil"). |
| `description` | `string` | Texto auxiliar exibido no card (ex.: "Extrato em CSV"). |
| `brand` | `string` | Cor principal do banco (hex), já usada para estilização dinâmica do card selecionado. |
| `accent` | `string` | Cor secundária/destaque (hex). |
| `logo` | `string` | Caminho do logo em `/public/banks/...`. |
| `available` | `boolean` | **Novo campo desta feature.** `true` = banco com parser implementado em `lib/importar/parsers/` e selecionável normalmente; `false` = banco "Em breve" — card com opacidade reduzida, badge sobreposto, clique bloqueado com toast informativo, e impede avanço (`canAnalyze`). |

### Valores iniciais (FR-002 / FR-003)

| `id` | `available` |
|---|---|
| `nubank` | `true` |
| `banco-do-brasil` | `false` |
| `picpay` | `false` |
| `bradesco` | `false` |
| `santander` | `false` |
| `c6` | `false` |
| `caixa` | `false` |
| `inter` | `false` |

### Regras de validação / invariantes

- **Cardinalidade**: `BANKS` deve sempre conter exatamente 8 entradas
  (mesmo conjunto de bancos exibidos hoje em `/importar`) — adicionar ou
  remover bancos da grid está fora do escopo desta feature (ver
  `spec.md` → Assumptions).
- **Unicidade**: cada `id` em `BANKS` é único (já é o caso hoje, pois `id` é
  usado como `key` de React e como valor enviado ao backend).
- **Relação com parsers**: `available: true` só deve ser definido para um
  `id` que tenha um parser correspondente em `lib/importar/parsers/` e que
  esteja tratado em `app/api/importar/preview/route.ts` (hoje: `nubank` ×
  `fatura`/`extrato`). Esta relação é uma convenção documentada na
  constituição (Proibição #8) e na "Estrutura de Projeto" — não é
  imposta por código nesta feature, mas é a invariante que `available`
  representa.

### Não há

- Sem novas tabelas, migrations ou alterações em `prisma/schema.prisma`.
- Sem `userId`, soft delete, ou qualquer dado por usuário — a configuração é
  global e compartilhada por todos os usuários.
- Sem estados/transições em runtime: `available` é lido uma vez na renderização
  da página (configuração estática, conforme `spec.md` → Assumptions).
