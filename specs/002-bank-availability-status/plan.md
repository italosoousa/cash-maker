# Implementation Plan: Status de Disponibilidade dos Bancos na Importação

**Branch**: `002-bank-availability-status` | **Date**: 2026-06-13 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-bank-availability-status/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

A tela `/importar` hoje lista 8 bancos, mas apenas o Nubank (conta e crédito)
tem parser implementado (`lib/importar/parsers/`). Os outros 7 bancos
(Banco do Brasil, PicPay, Bradesco, Santander, C6, Caixa Econômica, Banco
Inter) são selecionáveis normalmente e só falham (HTTP 422) quando o usuário
já chegou ao final do fluxo de upload.

A abordagem técnica é puramente de frontend/config: extrair o array `BANKS`
hoje definido dentro de `app/(dashboard)/importar/page.tsx` para um novo
arquivo de configuração `lib/importar/banks.config.ts`, adicionando um campo
`available: boolean` por banco. A página de importação passa a consumir essa
configuração para (a) renderizar o badge "Em breve" + opacidade reduzida +
cursor `not-allowed` nos bancos indisponíveis, (b) bloquear a seleção/clique
nesses bancos exibindo um toast informativo, e (c) desabilitar o botão
"Analisar" caso o banco selecionado não esteja disponível. Nenhuma rota de
API, service, repository ou schema do Prisma é alterada.

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode), Next.js 15 (App Router), React 19

**Primary Dependencies**: Tailwind CSS v4 (tokens existentes em `globals.css`), shadcn/ui (padrões de card/badge), Lucide React (ícones), Sonner (`toast`)

**Storage**: N/A — nenhuma persistência nova; configuração é um array TypeScript estático

**Testing**: Jest + ts-jest (já configurado em `jest.config.js`, ver `services/saving-plan-snapshot.service.test.ts` como referência)

**Target Platform**: Web (Next.js no Vercel)

**Project Type**: Aplicação web única (Next.js App Router) — sem frontend/backend separados

**Performance Goals**: Sem impacto perceptível; configuração estática lida em render, sem chamadas de rede adicionais

**Constraints**: Nenhuma dependência nova; comportamento do Nubank deve permanecer idêntico (FR-002); badge/estados visuais devem usar exclusivamente os CSS tokens do Design System (Princípio V) — sem `style` inline para cor, exceto o padrão já existente de `bank.brand`/`bank.accent` (cores dinâmicas por banco, já presente no código atual e fora do escopo desta feature)

**Scale/Scope**: 1 arquivo de configuração novo (`lib/importar/banks.config.ts`), 1 teste unitário novo, 1 componente de página modificado (`app/(dashboard)/importar/page.tsx`); 8 bancos no total (1 disponível, 7 em desenvolvimento)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Status | Justificativa |
|---|---|---|
| I — Stack Tecnológica Fixa | ✅ PASS | Nenhuma dependência nova. Usa apenas TypeScript, Tailwind v4 (tokens existentes), Lucide React e Sonner, já presentes no projeto. |
| II — Arquitetura em Camadas | ✅ N/A | Feature é puramente de configuração + apresentação (Client Component). Não há Route Handler, Service ou Repository novos/alterados — `/api/importar/preview` já trata banco sem parser com 422 e permanece inalterado. |
| III — Isolamento de Dados e Soft Delete | ✅ N/A | Nenhum dado de usuário é lido, escrito ou exibido; `banks.config.ts` é configuração estática compartilhada, sem `userId`. |
| IV — Transações Atômicas e Automação | ✅ N/A | Sem operações multi-tabela, sem cron, sem cálculo de saldo/snapshot. |
| V — Design System Liquid Glass | ✅ PASS | Badge "Em breve" e estados de card indisponível reutilizam tokens existentes (`--gray-900`, `--gray-500`, `--gray-200`, classes `rounded-full`/`text-[10px]` já usadas no indicador de "selecionado"). Nenhuma cor `red-*`/`green-*` do Tailwind introduzida. |
| VI — Segurança e Validação | ✅ N/A | Nenhuma nova entrada de usuário ou rota; o bloqueio de UI é um reforço de UX — a validação server-side (422 em `/api/importar/preview`) já existe como defesa em profundidade. |
| VII — Testes Obrigatórios | ✅ PASS (adaptado) | `lib/importar/banks.config.ts` não é um Service, mas recebe `banks.config.test.ts` (Jest) cobrindo a contagem de bancos, o flag `available` do Nubank e dos 7 bancos pendentes, evitando regressão na "fonte única de verdade" (FR-008). |
| Proibições Absolutas #8 | ✅ PASS | Esta feature é exatamente o mecanismo que impede habilitar um banco sem parser na tela de importação — `available: true` só deve ser setado quando existir parser correspondente em `lib/importar/parsers/`. |

Nenhuma violação a justificar em Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/002-bank-availability-status/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
lib/importar/
├── banks.config.ts        # NOVO — fonte única de verdade: BankConfig[] com campo `available`
├── banks.config.test.ts   # NOVO — testes: contagem de 8 bancos, Nubank available=true, demais 7 available=false
├── types.ts                # inalterado
├── categorizer.ts          # inalterado
├── keywords.ts             # inalterado
└── parsers/
    ├── nubank-account.ts   # inalterado
    └── nubank-credit.ts    # inalterado

app/(dashboard)/importar/
└── page.tsx                # MODIFICADO — remove array BANKS local, importa de banks.config.ts;
                             #   renderiza badge "Em breve" + opacidade + cursor not-allowed para
                             #   bancos com available=false; bloqueia clique com toast informativo;
                             #   inclui `available` no cálculo de `canAnalyze`

app/api/importar/preview/route.ts  # inalterado — já retorna 422 para banco sem parser
```

**Structure Decision**: Projeto único Next.js App Router (sem separação
frontend/backend). A mudança se concentra em `lib/importar/` (nova
configuração centralizada, conforme já antecipado na "Estrutura de Projeto"
da constituição: "Importação bancária: nenhum banco é habilitado... sem um
parser correspondente em `lib/importar/parsers/`") e no componente de página
existente `app/(dashboard)/importar/page.tsx`.

## Complexity Tracking

*Nenhuma violação da Constitution Check — seção não aplicável.*
