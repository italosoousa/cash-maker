# Feature Specification: Alertas e Notificações por Email

**Feature Branch**: `006-email-notifications-alerts`

**Created**: 2026-06-13

**Status**: Draft

**Input**: User description: "Sistema de notificações por email para os eventos mais críticos do cashmaker (vencimento de gasto fixo, orçamento atingido/ultrapassado, meta de poupança concluída, resumo semanal), com controle granular de quais alertas o usuário quer receber."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Gerenciar preferências de notificação (Priority: P1)

Como usuário, quero escolher quais tipos de alerta por email eu recebo, para
que minha caixa de entrada contenha apenas notificações relevantes para mim.

**Why this priority**: É a base de controle e privacidade sobre a qual todas
as demais notificações dependem — sem essa tela, o usuário não tem como optar
por sair (ou entrar) de nenhum tipo de alerta. Também é a parte da feature
mais simples de validar de forma isolada.

**Independent Test**: Pode ser testado isoladamente acessando a tela de
Perfil, alternando cada toggle de notificação e confirmando que o estado
salvo é mantido após recarregar a página, sem depender de nenhum email ser
efetivamente enviado.

**Acceptance Scenarios**:

1. **Given** um usuário acessando a tela de Perfil pela primeira vez,
   **When** ele visualiza a seção "Notificações", **Then** os alertas de
   gasto fixo, orçamento (80% e ultrapassado) e meta de poupança aparecem
   ativados por padrão, e o resumo semanal aparece desativado por padrão.
2. **Given** um usuário na tela de Perfil, **When** ele desativa o toggle de
   um tipo de notificação e sai da tela, **Then** ao retornar à tela de
   Perfil esse toggle permanece desativado.
3. **Given** um usuário com o toggle de "Orçamento ultrapassado" desativado,
   **When** ocorre um evento que normalmente geraria esse email, **Then**
   nenhum email desse tipo é enviado para esse usuário.

---

### User Story 2 - Alerta de orçamento atingido ou ultrapassado (Priority: P2)

Como usuário que definiu orçamentos por categoria, quero ser avisado por
email quando meus gastos em uma categoria atingirem 80% do limite ou
ultrapassarem 100%, para que eu possa agir mesmo sem abrir o aplicativo.

**Why this priority**: É o alerta com maior potencial de impacto direto no
comportamento financeiro do usuário e reforça o valor do módulo de
Orçamento por Categoria, sendo o evento de maior valor de retenção entre os
descritos.

**Independent Test**: Pode ser testado isoladamente registrando uma
transação de despesa que leve o gasto de uma categoria com orçamento
definido a 80% (ou a 100%+) do limite e confirmando que o usuário recebe um
email com a categoria, o valor gasto, o limite, o percentual atual e o valor
restante (ou excedido).

**Acceptance Scenarios**:

1. **Given** uma categoria com orçamento definido e gasto acumulado abaixo de
   80% no mês, **When** uma transação leva o gasto dessa categoria a atingir
   ou superar 80% do limite, **Then** o usuário recebe um email informando
   categoria, valor gasto, limite, percentual atual e valor restante.
2. **Given** o usuário já recebeu o email de 80% para uma categoria neste
   mês, **When** outra transação na mesma categoria mantém o gasto acima de
   80% (mas ainda abaixo de 100%), **Then** nenhum novo email de 80% é
   enviado para essa categoria neste mês.
3. **Given** uma categoria com gasto acumulado abaixo de 100% no mês,
   **When** uma transação leva o gasto dessa categoria a atingir ou superar
   100% do limite, **Then** o usuário recebe um email informando categoria,
   valor excedido e total gasto vs. limite.
4. **Given** o usuário já recebeu o email de orçamento ultrapassado para uma
   categoria neste mês, **When** novas transações mantêm o gasto acima de
   100% nessa categoria, **Then** nenhum novo email de "ultrapassado" é
   enviado para essa categoria neste mês.
5. **Given** o início de um novo mês, **When** uma transação leva uma
   categoria a atingir 80% ou 100% do orçamento desse novo mês, **Then** o
   usuário recebe os respectivos emails novamente, independentemente de já
   ter recebido no mês anterior.

---

### User Story 3 - Lembrete de gasto fixo próximo do vencimento (Priority: P3)

Como usuário com gastos fixos cadastrados, quero receber um email avisando
que um gasto fixo será gerado em breve, para que eu possa me planejar
financeiramente antes da data.

**Why this priority**: Ajuda a evitar surpresas no saldo e reforça o
planejamento, mas depende de um cron diário já existente e tem impacto mais
pontual do que os alertas de orçamento.

**Independent Test**: Pode ser testado isoladamente configurando um gasto
fixo ativo cuja próxima geração ocorra em 3 dias e confirmando que o usuário
recebe um email com nome, valor e data de vencimento desse gasto, e que o
mesmo aviso não é enviado novamente para o mesmo evento.

**Acceptance Scenarios**:

1. **Given** um gasto fixo ativo cuja próxima geração de transação ocorrerá
   em exatamente 3 dias, **When** o processo diário de verificação é
   executado, **Then** o usuário recebe um email com nome do gasto, valor e
   data de vencimento.
2. **Given** um gasto fixo inativo, **When** o processo diário de verificação
   é executado, **Then** nenhum email de lembrete é enviado para esse gasto.
3. **Given** um usuário já recebeu o lembrete de um gasto fixo para uma
   determinada data de geração, **When** o processo diário roda novamente
   antes dessa data de geração, **Then** o mesmo lembrete não é enviado uma
   segunda vez.

---

### User Story 4 - Resumo semanal por email (Priority: P4)

Como usuário, quero receber, opcionalmente, um resumo semanal por email com
minhas receitas, despesas, saldo e principais categorias de gasto, para
acompanhar minha evolução financeira sem precisar abrir o aplicativo.

**Why this priority**: É um recurso de engajamento contínuo de alto valor,
porém opt-in e de menor urgência do que alertas acionáveis (orçamento e
gastos fixos).

**Independent Test**: Pode ser testado isoladamente habilitando o resumo
semanal para um usuário com transações na semana anterior e confirmando que
ele recebe, na segunda-feira, um email com receitas, despesas, saldo e top 3
categorias daquela semana.

**Acceptance Scenarios**:

1. **Given** um usuário com o resumo semanal ativado e transações registradas
   na semana anterior, **When** chega a segunda-feira às 08:00 (horário de
   Brasília), **Then** o usuário recebe um email com receitas, despesas,
   saldo e as 3 categorias de maior gasto da semana anterior.
2. **Given** um usuário com o resumo semanal ativado mas sem nenhuma
   transação na semana anterior, **When** chega a segunda-feira às 08:00
   (horário de Brasília), **Then** nenhum email de resumo semanal é enviado
   para esse usuário.
3. **Given** um usuário com o resumo semanal desativado (padrão), **When**
   chega a segunda-feira às 08:00 (horário de Brasília), **Then** nenhum
   email de resumo semanal é enviado para esse usuário, independentemente de
   ter transações na semana.

---

### User Story 5 - Celebração de meta de poupança concluída (Priority: P5)

Como usuário que acompanha uma meta de poupança, quero receber um email de
parabéns quando atingir o valor total da meta, para celebrar a conquista no
momento em que ela acontece.

**Why this priority**: É um reforço positivo pontual e de baixa frequência
(evento único por meta), com menor impacto recorrente do que os demais
alertas, mas contribui para a percepção de valor do produto.

**Independent Test**: Pode ser testado isoladamente registrando um aporte que
faça uma meta de poupança atingir 100% do valor planejado e confirmando que o
usuário recebe um email de parabéns com o nome da meta, valor total e data de
conclusão, sem repetição em aportes futuros.

**Acceptance Scenarios**:

1. **Given** uma meta de poupança com valor acumulado abaixo do valor total,
   **When** o usuário registra um aporte que faz o valor acumulado atingir ou
   superar o valor total da meta, **Then** o usuário recebe um email de
   parabéns com nome da meta, valor total e data de conclusão.
2. **Given** uma meta de poupança já concluída (que já gerou o email de
   celebração), **When** o usuário registra um novo aporte adicional nessa
   meta, **Then** nenhum novo email de celebração é enviado para essa meta.

---

### Edge Cases

- O que acontece quando o usuário desativa um tipo de notificação após já ter
  recebido o alerta correspondente no mês/evento atual — o alerta já enviado
  é considerado "consumido" e não reenviado mesmo se o toggle for reativado
  no mesmo período?
- Como o sistema deve se comportar se o envio de um email falhar (indisponi-
  bilidade do provedor)? O evento deve ser tratado como "não enviado" e
  permitir nova tentativa em execução futura, sem duplicar o envio caso a
  falha seja apenas no transporte após o registro do evento como enviado?
- O que acontece se uma categoria atingir 100% do orçamento na mesma
  transação que também a faz atingir 80% pela primeira vez (ex.: salto direto
  de 70% para 105%)? Ambos os emails (80% e ultrapassado) devem ser
  enviados?
- O que acontece com o lembrete de gasto fixo (E1) se a data de geração do
  gasto fixo for alterada pelo usuário depois que o lembrete já foi enviado
  para a data antiga?
- Como o resumo semanal trata usuários com saldo negativo na semana — o
  conteúdo do email deve refletir esse estado sem alterar a lógica de envio?
- O que acontece se o usuário remover o orçamento de uma categoria no meio do
  mês, após já ter recebido o alerta de 80% ou de orçamento ultrapassado para
  essa categoria?
- Um usuário sem email válido cadastrado (caso seja possível no cadastro) não
  deve impedir o processamento dos demais usuários nas rotinas em lote (cron
  semanal e de gastos fixos).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST permitir que o usuário visualize e edite, na
  tela de Perfil, suas preferências de notificação por email para cada um dos
  tipos: lembrete de gasto fixo, orçamento em 80%, orçamento ultrapassado,
  meta de poupança concluída e resumo semanal.
- **FR-002**: O sistema MUST aplicar como padrão, para novos usuários, todas
  as preferências de notificação ativadas, exceto o resumo semanal, que MUST
  iniciar desativado (opt-in).
- **FR-003**: O sistema MUST enviar um email de lembrete para cada gasto fixo
  ativo cuja próxima data de geração de transação esteja a 3 dias de
  distância, contendo nome do gasto, valor e data de vencimento.
- **FR-004**: O sistema MUST NOT enviar mais de um lembrete de gasto fixo
  para a mesma ocorrência de geração (mesmo gasto fixo + mesma data de
  vencimento).
- **FR-005**: O sistema MUST enviar um email quando uma transação criada ou
  editada levar o gasto acumulado de uma categoria, no mês corrente, a
  atingir ou superar 80% do orçamento definido para essa categoria,
  informando categoria, valor gasto, limite, percentual atual e valor
  restante.
- **FR-006**: O sistema MUST enviar um email quando uma transação criada ou
  editada levar o gasto acumulado de uma categoria, no mês corrente, a
  atingir ou superar 100% do orçamento definido para essa categoria,
  informando categoria, valor excedido e total gasto vs. limite.
- **FR-007**: O sistema MUST limitar o envio dos emails de orçamento em 80% e
  de orçamento ultrapassado a, no máximo, uma vez por categoria por mês para
  cada um dos dois eventos, voltando a permitir o envio no mês seguinte.
- **FR-008**: O sistema MUST enviar um email de parabéns quando um aporte
  registrado em uma meta de poupança fizer o valor acumulado atingir ou
  superar o valor total da meta, contendo nome da meta, valor total e data de
  conclusão, no máximo uma vez por meta.
- **FR-009**: O sistema MUST enviar, toda segunda-feira às 08:00 (horário de
  Brasília), um resumo semanal por email para usuários com a preferência de
  resumo semanal ativada e que tiveram ao menos uma transação na semana
  anterior, contendo receitas, despesas, saldo e as 3 categorias de maior
  gasto da semana.
- **FR-010**: O sistema MUST NOT enviar nenhum email de um determinado tipo
  para um usuário que tenha desativado a preferência correspondente.
- **FR-011**: O sistema MUST garantir que cada email seja enviado apenas com
  os dados financeiros do próprio usuário destinatário (isolamento de
  dados).
- **FR-012**: O sistema MUST continuar processando os demais usuários em uma
  rotina em lote (resumo semanal, lembretes de gasto fixo) mesmo que o envio
  para um usuário específico falhe.

### Key Entities

- **Preferência de Notificação (NotificationPreference)**: representa as
  escolhas de um usuário sobre quais tipos de email deseja receber. Atributos
  principais: usuário proprietário e um indicador booleano por tipo de
  notificação (gasto fixo, orçamento 80%, orçamento ultrapassado, meta de
  poupança concluída, resumo semanal).
- **Evento de Notificação**: representa a ocorrência de um gatilho (vencimento
  de gasto fixo, cruzamento de 80%/100% de orçamento em uma categoria/mês,
  conclusão de meta de poupança, ou janela semanal) que pode resultar no envio
  de um email, respeitando as regras de frequência (uma vez por evento, por
  mês/categoria, ou por meta).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Usuários conseguem ativar ou desativar qualquer um dos 5 tipos
  de notificação em menos de 10 segundos a partir da tela de Perfil, com a
  alteração persistida imediatamente.
- **SC-002**: 100% dos eventos de orçamento atingido (80%) ou ultrapassado
  (100%) geram, no máximo, um email por categoria por mês, sem duplicidade.
- **SC-003**: Usuários com gastos fixos ativos recebem o lembrete de
  vencimento exatamente 3 dias antes da geração da transação correspondente,
  sem repetição para a mesma ocorrência.
- **SC-004**: Usuários que concluem uma meta de poupança recebem o email de
  celebração uma única vez por meta, no momento da conclusão.
- **SC-005**: Usuários com resumo semanal ativado e que tiveram movimentação
  na semana recebem o email até a segunda-feira às 08:00 (horário de
  Brasília); usuários sem movimentação ou com a preferência desativada não
  recebem esse email.
- **SC-006**: Nenhum usuário recebe um email contendo dados financeiros de
  outro usuário.

## Assumptions

- Esta feature depende do módulo de Orçamento por Categoria (Budget) para os
  eventos de orçamento em 80% e ultrapassado; os gatilhos descritos aqui
  pressupõem que um orçamento por categoria/mês já exista para o usuário.
- O envio de emails utiliza um provedor transacional externo já contratado
  pelo produto; aspectos de configuração de domínio/remetente são tratados
  como detalhe de implementação fora do escopo desta especificação.
- O cron diário de gastos fixos já existente é o ponto de verificação para o
  lembrete de 3 dias (E1); nenhuma nova frequência de execução diária precisa
  ser criada para esse evento.
- "Uma vez por mês por categoria" para os eventos de orçamento (E2/E3) é
  controlado pelo mês corrente da transação que disparou o evento, reiniciando
  a contagem a cada novo mês.
- Notificações push, SMS e notificações in-app (toasts ao abrir o sistema) não
  fazem parte deste escopo — apenas email.
- Não há necessidade de manter um histórico navegável de notificações
  enviadas para o usuário nesta versão.
