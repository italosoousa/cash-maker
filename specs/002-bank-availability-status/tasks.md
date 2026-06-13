---

description: "Task list for Status de Disponibilidade dos Bancos na Importação"
---

# Tasks: Status de Disponibilidade dos Bancos na Importação

**Input**: Design documents from `/specs/002-bank-availability-status/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/banks-config.md](./contracts/banks-config.md), [quickstart.md](./quickstart.md)

**Tests**: A spec (Princípio VII da constituição) e o `research.md` (§5) pedem
um teste unitário para `lib/importar/banks.config.ts` — está incluído na
Phase 5 (US3).

**Organization**: Tasks agrupadas por user story (spec.md) para permitir
implementação e teste independentes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos diferentes, sem dependências)
- **[Story]**: User story correspondente (US1, US2, US3)
- Caminhos de arquivo exatos em cada descrição

## Path Conventions

Projeto único Next.js App Router (sem frontend/backend separados). Caminhos
relativos à raiz do repositório, conforme `plan.md` → Project Structure.

---

## Phase 1: Setup

**Purpose**: Criar o novo módulo de configuração que sustenta toda a feature

- [X] T001 Criar `lib/importar/banks.config.ts` exportando a interface
  `BankConfig` com os campos `id`, `name`, `description`, `brand`, `accent`,
  `logo`, `available: boolean`, conforme `data-model.md` e
  `contracts/banks-config.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Fonte única de verdade de disponibilidade + página consumindo-a.
Bloqueia todas as user stories — nenhuma é testável sem isto.

**⚠️ CRITICAL**: Nenhuma user story pode começar antes desta fase estar completa

- [X] T002 Em `lib/importar/banks.config.ts`, adicionar
  `export const BANKS: BankConfig[]` com os 8 bancos hoje definidos em
  `app/(dashboard)/importar/page.tsx` (mesmos `id`/`name`/`description`/
  `brand`/`accent`/`logo`), definindo `available: true` para `nubank` e
  `available: false` para `banco-do-brasil`, `picpay`, `bradesco`,
  `santander`, `c6`, `caixa`, `inter` (FR-001, FR-002, FR-003)
- [X] T003 [P] Em `lib/importar/banks.config.ts`, adicionar
  `export function getBank(id: string): BankConfig | undefined` que retorna
  `BANKS.find(b => b.id === id)` (contracts/banks-config.md)
- [X] T004 [P] Em `app/(dashboard)/importar/page.tsx`, remover a interface
  local `Bank` e o array local `BANKS`, importando `BANKS` e o tipo
  `BankConfig` de `@/lib/importar/banks.config`; confirmar que a grid de
  bancos e o fluxo do Nubank renderizam exatamente como antes (sem mudança de
  comportamento nesta etapa)

**Checkpoint**: `banks.config.ts` é a fonte única de verdade; `page.tsx`
consome `BANKS` de lá. A partir daqui as user stories podem ser
implementadas.

---

## Phase 3: User Story 1 - Identificar bancos disponíveis para importação (Priority: P1) 🎯 MVP

**Goal**: Ao acessar `/importar`, o usuário vê imediatamente quais bancos
estão disponíveis (Nubank, sem alteração visual) e quais estão "Em breve"
(os outros 7, com opacidade reduzida + badge + cursor not-allowed).

**Independent Test**: Acessar `/importar` e verificar visualmente que o card
do Nubank está normal/selecionável e que os outros 7 cards exibem badge "Em
breve", opacidade reduzida e cursor not-allowed no hover.

### Implementation for User Story 1

- [X] T005 [US1] Em `app/(dashboard)/importar/page.tsx`, no `button` de cada
  card de banco (passo 1), para bancos com `available === false`: aplicar
  `opacity-50 cursor-not-allowed` e remover as classes de hover
  (`hover:bg-white/80 hover:shadow-md`) e o `group-hover:scale-105` do logo,
  mantendo o comportamento atual inalterado para `available === true`
  (FR-002, FR-004, FR-005)
- [X] T006 [US1] Em `app/(dashboard)/importar/page.tsx`, renderizar um badge
  "Em breve" (`absolute`, posicionado no canto superior do card — mesma
  posição do selo de "selecionado" — `bg-[var(--gray-900)] text-white
  text-[10px] font-bold rounded-full px-2 py-0.5`) sobreposto a cada card de
  banco com `available === false` (FR-004)

**Checkpoint**: Visualmente, Nubank está idêntico ao comportamento atual e os
outros 7 bancos exibem "Em breve" com opacidade reduzida e cursor
not-allowed. US1 é demonstrável de forma independente.

---

## Phase 4: User Story 2 - Impedir seleção e avanço com banco sem suporte (Priority: P1)

**Goal**: Clicar em um banco "Em breve" não seleciona o card e exibe um toast
informativo; o botão "Analisar" nunca fica habilitado com um banco
indisponível selecionado.

**Independent Test**: Clicar em um banco indisponível (ex.: Bradesco) →
nenhuma seleção ocorre, toast "Este banco estará disponível em breve" aparece,
e o botão "Analisar" permanece desabilitado mesmo preenchendo as demais
etapas. Selecionar Nubank → fluxo completo funciona sem regressão.

### Implementation for User Story 2

- [X] T007 [US2] Em `app/(dashboard)/importar/page.tsx`, no `onClick` do
  card de banco (passo 1): se `available === false`, chamar
  `toast.info('Este banco estará disponível em breve')` e retornar sem
  executar `setBankId`/`setFile`/`setError`; manter o comportamento atual
  para `available === true` (FR-006, FR-009)
- [X] T008 [US2] Em `app/(dashboard)/importar/page.tsx`, atualizar o cálculo
  de `canAnalyze` para exigir também que o banco selecionado esteja
  disponível, ex.: `const canAnalyze = !!bankId && !!importType && !!file &&
  !uploading && selectedBank?.available === true` (FR-007)

**Checkpoint**: US1 + US2 juntas eliminam completamente a falha silenciosa —
bancos sem parser não podem ser selecionados nem usados para avançar, com
feedback claro ao usuário.

---

## Phase 5: User Story 3 - Habilitar um novo banco sem alterar a interface (Priority: P3)

**Goal**: Garantir, via teste automatizado, que `banks.config.ts` é a única
fonte de verdade — alternar `available` para um banco não exige tocar em
`page.tsx`.

**Independent Test**: `pnpm test -- banks.config` passa cobrindo contagem de
bancos e os flags `available` esperados; alternar manualmente
`available: false → true` para um banco em `banks.config.ts` (sem editar
`page.tsx`) faz esse card se comportar como o do Nubank (quickstart.md §5).

### Implementation for User Story 3

- [X] T009 [P] [US3] Criar `lib/importar/banks.config.test.ts` (Jest/ts-jest)
  cobrindo: `BANKS` tem exatamente 8 entradas; `BANKS.find(b => b.id ===
  'nubank')?.available === true`; os ids `banco-do-brasil`, `picpay`,
  `bradesco`, `santander`, `c6`, `caixa`, `inter` têm `available === false`;
  `getBank('nubank')` retorna o objeto correto e `getBank('inexistente')`
  retorna `undefined` (FR-008, research.md §5)

**Checkpoint**: Todas as 3 user stories estão completas e testáveis de forma
independente.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validação final de qualidade e conformidade com a constituição

- [X] T010 [P] Rodar `pnpm lint` e `tsc --noEmit` (ou `pnpm build`) para
  garantir TypeScript strict sem `any` em `lib/importar/banks.config.ts` e
  `app/(dashboard)/importar/page.tsx` (Princípio I)
- [X] T011 Executar a validação manual descrita em `quickstart.md` (passos
  1–5) contra o servidor de dev (`pnpm dev`), confirmando SC-001 a SC-005

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências — pode começar imediatamente
- **Foundational (Phase 2)**: depende de T001 (interface `BankConfig` deve
  existir antes de popular `BANKS`) — BLOQUEIA todas as user stories
- **User Stories (Phase 3-5)**: todas dependem da Foundational (Phase 2)
  completa
  - US1 (Phase 3) e US2 (Phase 4) editam o mesmo arquivo
    (`app/(dashboard)/importar/page.tsx`) em seções diferentes — recomendado
    executar em sequência (US1 → US2) para evitar conflitos de edição, mas
    não há dependência lógica entre elas
  - US3 (Phase 5) só depende da Foundational (T002/T003); pode ser feita em
    paralelo a US1/US2 (arquivo de teste novo, não toca `page.tsx`)
- **Polish (Phase 6)**: depende de todas as user stories desejadas estarem
  completas

### User Story Dependencies

- **US1 (P1)**: depende apenas da Foundational (Phase 2)
- **US2 (P1)**: depende apenas da Foundational (Phase 2); não depende de US1,
  mas ambas tocam `page.tsx`
- **US3 (P3)**: depende apenas da Foundational (Phase 2, especificamente T002
  e T003)

### Parallel Opportunities

- T003 (`banks.config.ts` — helper `getBank`) e T004 (`page.tsx` — import da
  config) podem rodar em paralelo após T002 (arquivos diferentes)
- T009 (`banks.config.test.ts`, US3) pode rodar em paralelo a Phase 3/4 (US1
  e US2), pois é um arquivo novo e independente
- T010 (lint/typecheck) pode rodar em paralelo a T011 (validação manual), uma
  vez que toda a implementação esteja concluída

---

## Parallel Example: Foundational

```bash
# Após T002 (BANKS populado em banks.config.ts):
Task: "Add getBank(id) helper in lib/importar/banks.config.ts"          # T003
Task: "Update app/(dashboard)/importar/page.tsx to import BANKS from config"  # T004
```

## Parallel Example: US3 em paralelo a US1/US2

```bash
# Após Foundational (Phase 2) completa:
Task: "Create lib/importar/banks.config.test.ts with availability tests"  # T009 (US3)
Task: "Apply opacity/cursor/badge to unavailable bank cards in page.tsx"   # T005/T006 (US1)
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Phase 1: Setup (T001)
2. Completar Phase 2: Foundational (T002-T004) — CRÍTICO, bloqueia tudo
3. Completar Phase 3: US1 (T005-T006)
4. **PARAR e VALIDAR**: acessar `/importar` e confirmar visualmente o badge
   "Em breve" + opacidade + cursor not-allowed nos 7 bancos, e Nubank
   inalterado
5. Demonstrável como incremento isolado (US2 ainda não bloqueia o avanço,
   mas a indicação visual já está completa)

### Incremental Delivery

1. Setup + Foundational → base pronta (T001-T004)
2. US1 → validar visualmente → demo (T005-T006)
3. US2 → validar bloqueio de seleção/avanço → demo (T007-T008)
4. US3 → testes automatizados garantindo extensibilidade (T009)
5. Polish → lint/typecheck + quickstart completo (T010-T011)

---

## Notes

- [P] = arquivos diferentes, sem dependências entre si
- [Story] mapeia a tarefa para a user story correspondente em `spec.md`
- T005-T008 alteram o mesmo arquivo (`app/(dashboard)/importar/page.tsx`) em
  blocos distintos (renderização do card vs. `onClick`/`canAnalyze`); evitar
  edição paralela para não gerar conflitos
- Nenhuma migration, rota de API, service ou repository é criada/alterada
  nesta feature (ver Constitution Check em `plan.md`)
- Validar `quickstart.md` após T009 para confirmar SC-001 a SC-005
