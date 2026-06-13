# Quickstart: Status de Disponibilidade dos Bancos na Importação

Guia de validação end-to-end após a implementação (tasks geradas por
`/speckit-tasks` + `/speckit-implement`).

## Pré-requisitos

- Dependências instaladas (`pnpm install`)
- Servidor de dev rodando: `pnpm dev`
- Usuário autenticado (login em `/login`)

## 1. Rodar os testes unitários do config

```bash
pnpm test -- banks.config
```

**Esperado**:
- `BANKS` contém 8 entradas
- `nubank` → `available: true`
- `banco-do-brasil`, `picpay`, `bradesco`, `santander`, `c6`, `caixa`, `inter`
  → `available: false`

## 2. Validar visualmente a grid de bancos

1. Acessar `/importar`.
2. Confirmar que o card **Nubank** aparece sem nenhuma alteração: sem badge,
   opacidade normal, clicável (US1, FR-002).
3. Confirmar que os outros 7 cards exibem:
   - Badge "Em breve" sobreposto ao card (FR-004)
   - Opacidade reduzida (FR-004)
   - Cursor `not-allowed` ao passar o mouse (FR-005)

Referência: `spec.md` → User Story 1, Acceptance Scenarios 1–2.

## 3. Validar bloqueio de seleção e mensagem informativa

1. Clicar em um banco indisponível, ex.: **Bradesco**.
2. Confirmar:
   - O card não é selecionado (sem o selo de "selecionado" / sem destaque de
     cor de marca) (FR-006)
   - Aparece um toast informativo: "Este banco estará disponível em breve"
     (FR-006)
   - Nenhum erro aparece no console do navegador (FR-009 / SC-005)

Referência: `spec.md` → User Story 2, Acceptance Scenario 1.

## 4. Validar bloqueio do botão de avanço ("Analisar")

1. Sem nenhum banco disponível selecionado (ou com um banco indisponível
   "tentado"), confirmar que o botão **Analisar** permanece desabilitado
   (estilo cinza, `cursor-not-allowed`), independentemente de outras etapas
   (tipo de arquivo / arquivo CSV) estarem preenchidas.
2. Selecionar **Nubank** → **Extrato da conta** (ou **Fatura do cartão**) →
   selecionar um arquivo `.csv` válido.
3. Confirmar que o botão **Analisar** fica habilitado e o fluxo de upload
   funciona exatamente como antes (sem regressão) (FR-002, Acceptance
   Scenario US2.4).

Referência: `spec.md` → User Story 2, Acceptance Scenarios 3–4; SC-002.

## 5. Validar extensibilidade (sem alterar UI)

1. Em `lib/importar/banks.config.ts`, alterar temporariamente
   `available: false → true` para um banco qualquer (ex.: `picpay`), **sem**
   alterar `app/(dashboard)/importar/page.tsx`.
2. Recarregar `/importar` e confirmar que o card desse banco passa a se
   comportar como o do Nubank: sem badge "Em breve", opacidade normal,
   selecionável, e participa do `canAnalyze`.
3. Reverter a alteração (`available: true → false`) — este passo é apenas
   uma verificação manual de extensibilidade (US3 / SC-004), não deve ser
   commitado a menos que o parser correspondente já exista.

## Critérios de sucesso (resumo)

- [ ] SC-001: 7 de 8 bancos exibem "Em breve" + diferenciação visual
- [ ] SC-002: avanço bloqueado em 100% das tentativas com banco indisponível
- [ ] SC-003: diferenciação visual perceptível à primeira vista
- [ ] SC-004: habilitar um banco = 1 alteração em `banks.config.ts`, 0 em `page.tsx`
- [ ] SC-005: 0 erros de runtime ao interagir com bancos indisponíveis
