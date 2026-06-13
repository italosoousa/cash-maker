# Contract: `lib/importar/banks.config.ts`

Este não é um contrato de API HTTP — é o contrato interno que a tela de
importação (`app/(dashboard)/importar/page.tsx`) e qualquer trabalho futuro
de habilitação de bancos (Proibição #8 da constituição) devem respeitar.

## Interface exportada

```ts
export interface BankConfig {
  id:          string   // identificador estável, igual ao valor enviado em `bank` para /api/importar/preview
  name:        string   // nome de exibição
  description: string   // texto auxiliar do card
  brand:       string   // cor principal (hex)
  accent:      string   // cor secundária (hex)
  logo:        string   // caminho em /public
  available:   boolean  // true = selecionável; false = "Em breve"
}

export const BANKS: BankConfig[]

export function getBank(id: string): BankConfig | undefined
```

## Consumidores

- `app/(dashboard)/importar/page.tsx`:
  - Renderiza a grid a partir de `BANKS`.
  - Para `available === false`: aplica opacidade reduzida, badge "Em breve",
    `cursor-not-allowed`, bloqueia `onClick` (exibe
    `toast.info('Este banco estará disponível em breve')` e não chama
    `setBankId`).
  - `canAnalyze` passa a exigir `getBank(bankId)?.available === true`.

## Garantias do contrato (o que NÃO pode mudar sem nova feature)

1. `BANKS` sempre tem 8 entradas, na mesma ordem/ids atuais
   (`nubank`, `banco-do-brasil`, `picpay`, `bradesco`, `santander`, `c6`,
   `caixa`, `inter`).
2. `id` é estável e é o mesmo valor consumido por
   `app/api/importar/preview/route.ts` no campo `bank` do `FormData`.
3. Alterar `available: false → true` para um `id` é, por si só, suficiente
   para tornar o banco totalmente funcional na UI — nenhuma alteração em
   `page.tsx` é necessária (FR-008 / SC-004). **Pré-requisito**: o backend
   (`/api/importar/preview/route.ts`) já deve tratar esse `id` com um parser
   real; caso contrário o usuário avançaria e receberia 422 do servidor
   (a UI deixaria de bloquear, mas o backend continuaria bloqueando — a
   feature 002 não remove essa rede de segurança).

## Como habilitar um novo banco no futuro

1. Implementar o parser em `lib/importar/parsers/<banco>-*.ts`.
2. Adicionar o `case` correspondente em
   `app/api/importar/preview/route.ts`.
3. Em `lib/importar/banks.config.ts`, alterar `available: false` para
   `available: true` no `BankConfig` desse `id`.
4. Nenhuma alteração em `app/(dashboard)/importar/page.tsx` é necessária.
