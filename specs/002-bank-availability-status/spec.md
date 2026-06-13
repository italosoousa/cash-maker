# Feature Specification: Status de Disponibilidade dos Bancos na Importação

**Feature Branch**: `[002-bank-availability-status]`

**Created**: 2026-06-13

**Status**: Draft

**Input**: User description: "Importação bancária — desabilitar bancos sem parser implementado. A tela /importar exibe 8 bancos mas apenas Nubank (conta e crédito) tem parser implementado. Os outros 7 (BB, PicPay, Bradesco, Santander, C6, Caixa, Inter) provavelmente falham silenciosamente quando selecionados. Construir um sistema de status por banco na tela de importação, que indica claramente quais bancos estão disponíveis e quais estão em desenvolvimento."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Identificar bancos disponíveis para importação (Priority: P1)

Ao acessar a tela de importação, o usuário precisa identificar imediatamente
quais bancos já podem ser usados para importar extratos/faturas e quais ainda
estão em desenvolvimento, sem precisar tentar e descobrir por tentativa e erro.

**Why this priority**: É a base de toda a feature — sem uma indicação visual
clara, o usuário continua escolhendo bancos sem suporte e tendo uma experiência
ruim (falha silenciosa). Esta história sozinha já elimina a maior parte da
confusão.

**Independent Test**: Acessar `/importar` e verificar que o card do Nubank
aparece normal/selecionável, enquanto os cards dos demais 7 bancos exibem um
indicador visual de "Em breve" (badge sobreposto + opacidade reduzida).

**Acceptance Scenarios**:

1. **Given** o usuário está na tela `/importar`, **When** a grid de bancos é
   carregada, **Then** o card do Nubank é exibido sem nenhuma alteração visual
   em relação ao comportamento atual.
2. **Given** o usuário está na tela `/importar`, **When** a grid de bancos é
   carregada, **Then** os cards de Banco do Brasil, PicPay, Bradesco,
   Santander, C6, Caixa e Inter exibem opacidade reduzida e um badge "Em breve"
   sobreposto ao card.

---

### User Story 2 - Impedir seleção e avanço com banco sem suporte (Priority: P1)

Quando o usuário tenta interagir com um banco marcado como "Em breve", o
sistema impede a seleção (ou informa que ainda não está disponível) e nunca
permite avançar no fluxo de importação com esse banco selecionado.

**Why this priority**: Sem este bloqueio, a indicação visual da User Story 1 é
apenas cosmética — o usuário ainda poderia avançar e enfrentar a falha
silenciosa que a feature busca eliminar. Este é o requisito que efetivamente
resolve o problema relatado.

**Independent Test**: Clicar em um card de banco indisponível (ex.: Bradesco)
e confirmar que (a) o card não fica selecionado, (b) uma mensagem informativa
é exibida ao usuário, e (c) o botão de avançar/analisar permanece desabilitado
mesmo que outras etapas do formulário estejam preenchidas.

**Acceptance Scenarios**:

1. **Given** o usuário está na tela `/importar`, **When** ele clica no card de
   um banco indisponível, **Then** o card não é selecionado e o sistema exibe
   uma mensagem informativa ("Este banco estará disponível em breve").
2. **Given** um banco indisponível está com o cursor sobre o seu card,
   **When** o usuário passa o mouse, **Then** o cursor exibido indica que a
   ação não é permitida (not-allowed).
3. **Given** nenhum banco disponível foi selecionado (ou um banco indisponível
   foi "selecionado" por qualquer meio), **When** o usuário tenta avançar para
   a etapa de análise/importação, **Then** o botão de avançar permanece
   desabilitado e o avanço não ocorre.
4. **Given** o usuário seleciona o Nubank (conta ou crédito), **When** ele
   completa as demais etapas do fluxo, **Then** o comportamento de seleção e
   avanço permanece idêntico ao atual (sem regressões).

---

### User Story 3 - Habilitar um novo banco sem alterar a interface (Priority: P3)

Quando um novo parser de banco for implementado no futuro, a equipe deve
conseguir liberar esse banco para os usuários alterando apenas a configuração
de disponibilidade, sem precisar tocar nos componentes visuais da tela de
importação.

**Why this priority**: Não afeta a experiência do usuário final hoje, mas é
essencial para que a solução seja sustentável e não exija retrabalho visual a
cada novo parser entregue. Prioridade mais baixa porque não é percebida pelo
usuário diretamente.

**Independent Test**: Alterar a configuração de disponibilidade de um banco de
"em desenvolvimento" para "disponível" e confirmar que, sem qualquer alteração
de código de interface, o card desse banco passa a se comportar como o do
Nubank (selecionável, sem badge, sem bloqueio de avanço).

**Acceptance Scenarios**:

1. **Given** um banco está marcado como "em desenvolvimento" na configuração
   de disponibilidade, **When** essa configuração é alterada para
   "disponível", **Then** o card desse banco passa a ser selecionável
   normalmente, sem badge "Em breve" e sem bloqueio no avanço — sem qualquer
   alteração nos componentes de tela.

---

### Edge Cases

- O que acontece se o usuário selecionar um banco disponível, avançar pelas
  etapas seguintes (tipo de arquivo, upload de arquivo) e, antes de finalizar,
  o status desse banco for alterado para indisponível? → Fora do escopo desta
  feature (mudança de configuração em tempo real durante uma sessão ativa não é
  um cenário considerado); a configuração é tratada como estática durante o
  carregamento da página.
- O que acontece se, por algum motivo, nenhum banco estiver disponível? → A
  tela continua funcional: todos os cards exibem "Em breve" e o avanço
  permanece bloqueado para qualquer seleção; nenhum erro de runtime deve
  ocorrer.
- Como o sistema garante que um banco indisponível nunca chega a disparar uma
  chamada de upload/análise? → O botão de avanço deve permanecer desabilitado
  sempre que o banco selecionado (ou a ausência de seleção válida) não atender
  ao requisito de disponibilidade, independente de outras etapas estarem
  completas.
- Usuários que navegam por teclado/leitores de tela devem perceber que um card
  de banco indisponível não é uma opção interativa válida (estado "desabilitado"
  comunicado de forma acessível).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST exibir os 8 bancos atualmente listados na grid de
  importação, cada um com um status de disponibilidade definido (disponível ou
  em desenvolvimento).
- **FR-002**: O sistema MUST exibir o banco Nubank (conta e crédito) como
  disponível, sem qualquer alteração visual ou comportamental em relação ao
  estado atual.
- **FR-003**: O sistema MUST exibir os bancos Banco do Brasil, PicPay,
  Bradesco, Santander, C6, Caixa Econômica e Banco Inter como "em
  desenvolvimento" (indisponíveis) na grid de importação.
- **FR-004**: Para cada banco marcado como indisponível, o sistema MUST exibir
  um indicador visual de "Em breve" sobreposto ao card e reduzir a opacidade do
  card.
- **FR-005**: Para cada banco marcado como indisponível, o sistema MUST indicar
  visualmente, ao passar o cursor sobre o card, que a interação não é permitida.
- **FR-006**: Quando o usuário clicar em um card de banco indisponível, o
  sistema MUST impedir a seleção desse banco e MUST exibir uma mensagem
  informativa ao usuário ("Este banco estará disponível em breve").
- **FR-007**: O sistema MUST impedir o avanço para a etapa de
  análise/importação sempre que o banco selecionado estiver marcado como
  indisponível.
- **FR-008**: O sistema MUST manter uma única fonte de configuração para o
  status de disponibilidade de cada banco, de forma que liberar um novo banco
  exija apenas alterar essa configuração, sem alterações nos componentes
  visuais da tela de importação.
- **FR-009**: Selecionar, clicar ou interagir de qualquer forma com um banco
  indisponível MUST NOT gerar erros de execução (runtime) na tela de
  importação.

### Key Entities

- **Banco (Bank)**: Representa uma instituição financeira listada na tela de
  importação. Atributos relevantes: identificador, nome de exibição, descrição,
  identidade visual (cor/logo) e status de disponibilidade (disponível / em
  desenvolvimento). O status de disponibilidade determina se o banco pode ser
  selecionado e usado para avançar no fluxo de importação.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos bancos sem parser implementado (7 de 8) exibem o
  indicador "Em breve" e ficam visualmente diferenciados ao carregar a tela de
  importação.
- **SC-002**: 0% das tentativas de avanço com um banco indisponível selecionado
  chegam à etapa de análise/upload — o avanço é bloqueado em 100% dos casos.
- **SC-003**: Usuários conseguem identificar, em menos de 3 segundos de
  observação da tela, quais bancos podem ser usados imediatamente.
- **SC-004**: Liberar um novo banco para uso (quando o parser correspondente
  estiver pronto) requer uma única alteração de configuração, sem qualquer
  edição nos componentes visuais da tela de importação.
- **SC-005**: 0 erros de runtime registrados ao interagir (clicar, passar o
  cursor, tentar selecionar) com bancos indisponíveis.

## Assumptions

- O conjunto de 8 bancos exibidos na tela `/importar` permanece o mesmo desta
  feature; nenhum banco novo é adicionado ou removido da grid.
- "Avançar no wizard" corresponde à ação que leva o usuário da seleção de
  banco/arquivo para a etapa de análise/processamento do extrato (atualmente o
  botão "Analisar").
- A mensagem informativa para bancos indisponíveis é exibida como notificação
  (toast), seguindo o padrão visual já usado no restante do produto.
- O status de disponibilidade de cada banco é tratado como configuração
  estática carregada no momento de exibição da tela (não há necessidade de
  atualização em tempo real durante a sessão do usuário).
- Bancos atualmente indisponíveis (BB, PicPay, Bradesco, Santander, C6, Caixa,
  Inter) continuam exibindo seus dados informativos atuais (nome, descrição,
  logo); apenas o status de disponibilidade e os indicadores visuais
  associados são adicionados.
