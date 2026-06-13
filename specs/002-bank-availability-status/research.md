# Research: Status de Disponibilidade dos Bancos na Importação

A especificação não deixou nenhum `[NEEDS CLARIFICATION]` pendente. Esta
pesquisa documenta as decisões de implementação tomadas a partir dos padrões
já existentes em `app/(dashboard)/importar/page.tsx`,
`app/api/importar/preview/route.ts` e da constituição do projeto.

## 1. Onde fica a "fonte única de verdade" de disponibilidade

**Decision**: Criar `lib/importar/banks.config.ts`, exportando:
- `interface BankConfig` (id, name, description, brand, accent, logo,
  `available: boolean`)
- `export const BANKS: BankConfig[]` — os 8 bancos atuais, com Nubank
  `available: true` e os demais 7 `available: false`
- `export function getBank(id: string): BankConfig | undefined` (helper de
  conveniência reaproveitável por `page.tsx` e por testes)

**Rationale**: O array `BANKS` hoje vive dentro do componente de página
(`app/(dashboard)/importar/page.tsx`). Movê-lo para `lib/importar/` alinha
com a seção "Estrutura de Projeto" da constituição, que já trata
`lib/importar/parsers/` como o diretório que define quais bancos têm suporte
real, e satisfaz FR-008/SC-004 (liberar um banco = mudar `available: true` em
um único arquivo, sem tocar na UI).

**Alternatives considered**:
- Manter o array em `page.tsx` e apenas adicionar o campo `available` ali —
  rejeitado porque mistura dados de configuração com o componente de
  apresentação e torna `banks.config.test.ts` (Princípio VII) menos natural
  de escrever/importar.
- Buscar a disponibilidade via API (`/api/importar/banks`) — rejeitado como
  complexidade desnecessária: a lista de bancos é estática, não depende de
  `userId` nem de dados do banco de dados, e adicionaria uma rota sem
  necessidade (viola "YAGNI" / Proibição #7 de dependências/complexidade sem
  justificativa).

## 2. Mensagem informativa ao clicar em banco indisponível

**Decision**: Usar `toast.info('Este banco estará disponível em breve')` da
biblioteca Sonner.

**Rationale**: Sonner já é a biblioteca de toast do projeto (Princípio I) e já
é usada no fluxo de importação — `app/(dashboard)/importar/revisar/page.tsx`
usa `toast.error(...)` e `toast.success(...)`. `toast.info(...)` é a variante
semanticamente correta para uma mensagem informativa (não é erro nem
sucesso), conforme redação do FR-006 ("mensagem informativa").

**Alternatives considered**: `toast.error(...)` — rejeitado porque o clique
não é um erro do usuário, é uma limitação temporária do produto; usar essa
variante criaria uma falsa impressão de que algo deu errado.

## 3. Estilo visual do badge "Em breve" e do card indisponível

**Decision**:
- Badge "Em breve": pill `absolute` no canto superior do card (mesma posição
  usada hoje pelo selo de "selecionado"), com `bg-[var(--gray-900)]
  text-white text-[10px] font-bold rounded-full px-2 py-0.5`.
- Card indisponível: `opacity-50 cursor-not-allowed`, sem as classes de hover
  (`hover:bg-white/80 hover:shadow-md`) e sem o efeito `group-hover:scale-105`
  do logo.
- Nenhuma cor nova é introduzida; tudo usa a escala neutra `--gray-*` já
  definida em `globals.css`, conforme Princípio V.

**Rationale**: Reaproveita exatamente os tokens e padrões de pill/badge já
presentes no mesmo arquivo (`page.tsx`), minimizando CSS novo e mantendo
consistência visual com o restante do Design System Liquid Glass.

**Alternatives considered**: Badge colorido (`--status-warn`/amber, já usado
no aviso de deduplicação da etapa 2) — rejeitado para não confundir "Em breve"
com um alerta de atenção/erro; um indicador neutro (cinza) comunica "estado
informativo, não acionável" de forma mais clara.

## 4. Onde entra o gate de avanço ("Próximo"/"Analisar")

**Decision**: Estender a expressão booleana `canAnalyze` existente:

```ts
const canAnalyze = !!bankId && !!importType && !!file && !uploading
                    && selectedBank?.available === true
```

**Rationale**: Por suposição documentada na spec, "avançar no wizard"
corresponde ao botão "Analisar" — o único ponto de avanço real do fluxo atual
(não há um botão "Próximo" separado por etapa). Adicionar a condição ao
`canAnalyze` existente garante, com uma única alteração, que o botão fique
desabilitado (FR-007) sempre que o banco selecionado não tiver suporte,
reaproveitando o estilo "desabilitado" (`bg-[var(--gray-200)]
text-[var(--gray-400)] cursor-not-allowed`) já implementado.

**Alternatives considered**: Impedir a seleção do banco indisponível por
completo (nunca setar `bankId`) tornaria `canAnalyze` sempre `false` para
esses bancos sem precisar do `&& selectedBank?.available === true` — mas a
spec (FR-006 + Acceptance Scenario US2.1) exige que o clique seja tratado
*explicitamente* com feedback (toast), então a seleção precisa ser
interceptada no `onClick`, e o gate em `canAnalyze` funciona como defesa
redundante (FR-009: nunca deve ser possível avançar mesmo em caminhos
inesperados).

## 5. Estratégia de testes

**Decision**: Criar `lib/importar/banks.config.test.ts` (Jest + ts-jest, já
configurado via `jest.config.js` desde a feature 001) cobrindo:
- `BANKS` tem exatamente 8 entradas
- `BANKS.find(b => b.id === 'nubank')?.available === true`
- Todos os outros 7 ids (`banco-do-brasil`, `picpay`, `bradesco`, `santander`,
  `c6`, `caixa`, `inter`) têm `available === false`
- `getBank('nubank')` retorna o objeto correto; `getBank('inexistente')`
  retorna `undefined`

**Rationale**: Não há Service/Repository nesta feature, mas o Princípio VII
exige defesa automatizada para a "fonte única de verdade" — um teste simples
e rápido evita que uma futura edição do config quebre silenciosamente
FR-002/FR-003/SC-001 (ex.: alguém marcar Nubank como `false` por engano, ou
remover um banco da lista).

**Alternatives considered**: Teste de componente (RTL) para `page.tsx` —
considerado fora do escopo desta feature porque o projeto não tem setup de
testes de componente React configurado (apenas Jest/ts-jest para
services/lib); a validação visual/comportamental fica a cargo do
`quickstart.md` (verificação manual via dev server).
