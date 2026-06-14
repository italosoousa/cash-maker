# Feature Specification: Múltiplas Contas Financeiras e Patrimônio Líquido (Net Worth)

**Feature Branch**: `007-accounts-net-worth`

**Created**: 2026-06-14

**Status**: Draft

**Input**: User description: "CRUD de contas financeiras (corrente, poupança, cartão de crédito, carteira, investimento), saldo por conta, transferências internas entre contas e visão consolidada de patrimônio líquido (net worth), incluindo gráfico de evolução histórica baseado em snapshots mensais."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Gerenciar contas e visualizar patrimônio líquido (Priority: P1)

Como usuário, quero cadastrar minhas contas financeiras (conta corrente,
poupança, cartão de crédito, carteira e investimento), ver o saldo atual de
cada uma e visualizar meu patrimônio líquido total (ativos menos passivos),
para ter uma visão completa e realista da minha situação financeira.

**Why this priority**: É o núcleo da feature — sem o cadastro de contas e o
cálculo do patrimônio líquido, não existe a funcionalidade. É também o
diferencial de valor mais percebido em relação a produtos concorrentes.

**Independent Test**: Pode ser testado isoladamente cadastrando 2-3 contas de
tipos diferentes (ex.: conta corrente, cartão de crédito e poupança), com
saldos/lançamentos associados, acessando a tela "Contas" e confirmando que
cada conta exibe seu saldo correto, o cartão de crédito exibe o limite
disponível, e o card de Patrimônio Líquido exibe o valor correto de
ativos − passivos.

**Acceptance Scenarios**:

1. **Given** o usuário está na tela "Contas" sem nenhuma conta cadastrada,
   **When** ele clica em "Adicionar conta" e preenche nome, tipo e demais
   campos do tipo escolhido, **Then** uma nova conta é criada e exibida como
   um card no grid.
2. **Given** o usuário possui uma conta do tipo Cartão de Crédito com limite
   definido, **When** ele acessa a tela "Contas", **Then** o card dessa conta
   exibe o limite disponível, calculado como limite total menos a fatura
   atual (saldo devedor).
3. **Given** o usuário possui contas de diferentes tipos com saldos variados
   (incluindo um cartão de crédito com saldo devedor), **When** ele acessa a
   tela "Contas", **Then** um card especial "Patrimônio Líquido" exibe o valor
   total calculado como (soma dos saldos de conta corrente, poupança,
   carteira e investimento) menos (soma dos saldos devedores de cartões de
   crédito).
4. **Given** o usuário clica em um card de conta, **When** a navegação ocorre,
   **Then** ele é levado a uma visão de extrato (lista de transações)
   filtrada apenas pelas transações daquela conta.
5. **Given** o usuário edita o nome, tipo, limite ou cor de uma conta
   existente, **When** ele salva o formulário, **Then** as alterações são
   refletidas imediatamente no card da conta.
6. **Given** o usuário está autenticado, **When** ele acessa a tela "Contas" ou
   qualquer endpoint relacionado, **Then** apenas as contas pertencentes a ele
   são exibidas/retornadas (isolamento por `userId`).

---

### User Story 2 - Transferir valores entre contas (Priority: P2)

Como usuário, quero registrar transferências de valores entre minhas contas
(ex.: do meu salário na conta corrente para a poupança, ou um pagamento de
fatura do cartão de crédito a partir da conta corrente), para que o saldo de
cada conta reflita corretamente o dinheiro disponível, sem distorcer meus
totais de receitas e despesas.

**Why this priority**: Sem transferências, mover dinheiro entre contas seria
incorretamente registrado como receita/despesa, inflando os totais do
dashboard. Esta funcionalidade depende do cadastro de contas (User Story 1),
mas o produto já entrega valor com apenas o CRUD de contas e o patrimônio
líquido calculado a partir de transações existentes.

**Independent Test**: Pode ser testado isoladamente criando uma transação do
tipo "Transferência" entre duas contas existentes, e confirmando que (a) o
saldo da conta de origem diminui pelo valor transferido, (b) o saldo da conta
de destino aumenta pelo mesmo valor, e (c) os totais de receitas e despesas
exibidos no dashboard para o período permanecem inalterados.

**Acceptance Scenarios**:

1. **Given** o usuário está criando um novo lançamento, **When** ele seleciona
   o tipo "Transferência" e informa conta de origem, conta de destino, valor e
   data, **Then** o sistema registra a transferência, debita o valor da conta
   de origem e credita o valor na conta de destino.
2. **Given** uma transferência foi registrada entre duas contas, **When** o
   usuário consulta o dashboard de receitas e despesas do período, **Then** o
   valor da transferência não é somado nem em receitas nem em despesas.
3. **Given** o usuário está criando uma transferência, **When** ele seleciona
   a mesma conta como origem e destino, **Then** o sistema impede o envio e
   exibe uma mensagem de erro.
4. **Given** uma transferência aparece no extrato de uma conta, **When** o
   usuário visualiza o extrato da conta de origem e o da conta de destino,
   **Then** a transferência aparece em ambos os extratos, identificada como
   saída em uma e entrada na outra.

---

### User Story 3 - Acompanhar evolução histórica do patrimônio líquido (Priority: P3)

Como usuário, quero visualizar um gráfico com a evolução do meu patrimônio
líquido mês a mês, para entender se minha situação financeira está
melhorando ou piorando ao longo do tempo.

**Why this priority**: É um complemento analítico de alto valor percebido,
mas o produto já é totalmente utilizável e entrega o diferencial principal
(visão consolidada de contas e patrimônio líquido atual) com as User Stories
1 e 2 implementadas.

**Independent Test**: Pode ser testado isoladamente garantindo que existam
snapshots mensais de patrimônio líquido para pelo menos dois meses diferentes
e confirmando que a tela "Contas" exibe um gráfico de linha/área mostrando a
evolução do valor entre esses meses.

**Acceptance Scenarios**:

1. **Given** o sistema registrou snapshots mensais do patrimônio líquido do
   usuário para os últimos meses, **When** o usuário acessa a tela "Contas",
   **Then** um gráfico exibe a evolução do patrimônio líquido ao longo desses
   meses, em ordem cronológica.
2. **Given** o usuário ainda não possui snapshots suficientes (ex.: primeiro
   mês de uso), **When** ele acessa a tela "Contas", **Then** o gráfico exibe
   um estado vazio/placeholder informando que o histórico será construído nos
   próximos meses, sem quebrar a tela.

---

### Edge Cases

- O que acontece se o usuário tentar excluir uma conta que possui transações
  vinculadas? (ver FR-013)
- Como uma conta de Cartão de Crédito sem limite definido deve ser exibida
  (sem informação de "limite disponível" em vez de erro ou valor zero)?
- O que acontece com as transações já existentes, criadas antes desta feature,
  que não possuem conta associada? (ver FR-002 e Assumptions)
- Como o saldo de uma conta de Investimento é mantido em dia, já que seu valor
  não decorre necessariamente de lançamentos de receita/despesa do dia a dia?
  (ver FR-005)
- Uma conta marcada como inativa (`isActive = false`) deixa de ser exibida no
  grid de contas e deixa de ser somada no patrimônio líquido, mas seu extrato
  histórico continua acessível.
- Se o patrimônio líquido total for negativo (passivos maiores que ativos), o
  card de Patrimônio Líquido deve sinalizar isso visualmente como alerta,
  seguindo o padrão de saldo negativo já definido para o dashboard (RN01).
- Uma transferência não pode ter conta de origem igual à conta de destino.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST permitir que o usuário crie, visualize, edite e
  exclua/desative contas financeiras dos tipos: Conta Corrente, Conta
  Poupança, Cartão de Crédito, Carteira/Dinheiro e Investimento.
- **FR-002**: O sistema MUST permitir que transações existentes e novas
  transações tenham uma conta associada de forma opcional, sem quebrar a
  exibição dos relatórios e do dashboard para transações sem conta associada.
- **FR-003**: O sistema MUST calcular o saldo de cada conta em tempo real, com
  base na soma das transações (receitas, despesas e transferências) associadas
  a ela.
- **FR-004**: Para contas do tipo Cartão de Crédito, o sistema MUST exibir o
  "limite disponível", calculado como o limite de crédito cadastrado menos o
  saldo devedor atual (fatura). Se nenhum limite tiver sido cadastrado, o
  sistema MUST omitir a informação de limite disponível em vez de exibir um
  valor incorreto.
- **FR-005**: Para contas do tipo Investimento, o sistema MUST permitir que o
  usuário atualize manualmente o saldo atual da conta (refletindo a
  valorização/desvalorização do investimento), mantendo a consistência com o
  modelo de saldo calculado a partir de transações descrito em FR-003.
- **FR-006**: O sistema MUST exibir, na tela "Contas", um grid com um card por
  conta contendo nome, tipo (com ícone correspondente), e saldo atual.
- **FR-007**: O sistema MUST exibir, na tela "Contas", um card especial de
  "Patrimônio Líquido" calculado como a soma dos saldos de contas classificadas
  como ativos (Conta Corrente, Poupança, Carteira, Investimento) menos a soma
  dos saldos devedores das contas classificadas como passivos (Cartão de
  Crédito).
- **FR-008**: O sistema MUST sinalizar visualmente, no card de Patrimônio
  Líquido, quando o valor total for negativo (passivos maiores que ativos),
  seguindo o padrão visual de alerta já usado para saldo negativo (RN01).
- **FR-009**: O sistema MUST permitir que o usuário clique em uma conta e
  visualize o extrato (lista de transações) filtrado apenas por aquela conta.
- **FR-010**: O sistema MUST oferecer, no formulário de lançamento de
  transação, um tipo "Transferência" que exige a seleção de uma conta de
  origem e uma conta de destino, ambas pertencentes ao usuário autenticado.
- **FR-011**: O sistema MUST debitar o valor da transferência do saldo da
  conta de origem e creditar o mesmo valor no saldo da conta de destino,
  mantendo a transferência visível no extrato de ambas as contas.
- **FR-012**: O sistema MUST excluir transações do tipo Transferência do
  cálculo de totais de receitas e despesas exibidos no dashboard e em
  relatórios.
- **FR-013**: O sistema MUST impedir a exclusão de uma conta que possua
  transações vinculadas (incluindo transferências), permitindo nesse caso
  apenas a desativação da conta (`isActive = false`). Contas sem nenhuma
  transação vinculada podem ser excluídas permanentemente.
- **FR-014**: O sistema MUST impedir o registro de uma transferência cuja
  conta de origem seja igual à conta de destino, exibindo uma mensagem de erro
  ao usuário.
- **FR-015**: O sistema MUST registrar mensalmente um snapshot do patrimônio
  líquido do usuário (valor total, ativos e passivos na data do snapshot).
- **FR-016**: O sistema MUST exibir, na tela "Contas", um gráfico de evolução
  do patrimônio líquido ao longo dos meses com snapshots disponíveis,
  exibindo um estado vazio apropriado quando não houver histórico suficiente.
- **FR-017**: O sistema MUST garantir que todas as operações de contas,
  transferências e snapshots de patrimônio líquido sejam isoladas por
  `userId`, de forma que um usuário nunca visualize ou manipule contas ou
  dados de outro usuário (RN03).
- **FR-018**: O sistema MUST adicionar um item "Contas" ao menu lateral de
  navegação, levando à tela `/accounts`.
- **FR-019**: Contas desativadas (`isActive = false`) MUST deixar de ser
  exibidas no grid de contas e MUST deixar de ser somadas no cálculo do
  patrimônio líquido e nos snapshots futuros, mas seu extrato histórico
  permanece acessível.

### Key Entities

- **Account (Conta)**: Representa uma conta financeira do usuário. Atributos
  principais: nome, tipo (Conta Corrente, Poupança, Cartão de Crédito,
  Carteira, Investimento), saldo atual, limite de crédito (somente para
  Cartão de Crédito), cor de identificação visual e status (ativa/inativa).
  Pertence a um único usuário.
- **Transaction (Transação)**: Entidade existente, estendida para
  opcionalmente referenciar uma Conta de origem e, no caso de transferências,
  também uma Conta de destino. Ganha um novo tipo "Transferência", que não é
  classificado como receita nem despesa.
- **NetWorthSnapshot (Snapshot de Patrimônio Líquido)**: Registro mensal do
  valor total de patrimônio líquido do usuário em uma data de referência,
  incluindo a decomposição entre ativos e passivos, usado para exibir o
  gráfico de evolução histórica.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário consegue cadastrar uma nova conta financeira em menos
  de 30 segundos, do clique em "Adicionar conta" até o card aparecer no grid.
- **SC-002**: O valor de Patrimônio Líquido exibido corresponde exatamente
  (sem divergência) à soma manual dos saldos de todas as contas ativas do
  usuário, considerando ativos menos passivos.
- **SC-003**: Após registrar uma transferência entre duas contas, ambos os
  saldos de conta são atualizados imediatamente e os totais de receitas e
  despesas do período exibidos no dashboard permanecem com a mesma diferença
  de zero centavos em relação ao valor antes da transferência.
- **SC-004**: Usuários com pelo menos dois meses de histórico conseguem
  visualizar a evolução do patrimônio líquido em um único gráfico, sem
  necessidade de navegação adicional.
- **SC-005**: 100% das contas, transações de transferência e snapshots de
  patrimônio líquido retornados por qualquer tela ou endpoint pertencem
  exclusivamente ao usuário autenticado.
- **SC-006**: Para contas de Cartão de Crédito com limite cadastrado, o valor
  de "limite disponível" exibido é sempre igual a limite total menos fatura
  atual, com precisão de centavos.

## Assumptions

- Transações criadas antes desta feature permanecem sem conta associada
  (`accountId = null`); elas continuam sendo somadas normalmente nos totais
  gerais do dashboard e relatórios, mas não aparecem no extrato de nenhuma
  conta específica até que o usuário as edite e associe a uma conta.
- Ao criar uma nova conta, o usuário pode informar um "saldo inicial"; esse
  valor é registrado internamente como um lançamento de ajuste, para que o
  saldo da conta continue sendo sempre a soma das transações associadas
  (consistente com FR-003).
- Para contas de Investimento, a atualização manual do saldo (FR-005) também é
  implementada internamente como um lançamento de ajuste automático, mantendo
  a regra de saldo calculado por soma de transações válida para todos os tipos
  de conta.
- Os snapshots mensais de patrimônio líquido seguem o mesmo padrão de
  agendamento (cron diário/mensal em `America/Sao_Paulo`) já adotado para
  outras rotinas automáticas do sistema (ex.: gastos fixos, snapshots de
  plano de poupança).
- Sincronização bancária automática (Open Finance/Pluggy), importação de
  extrato vinculada a contas específicas e suporte a múltiplas moedas estão
  fora do escopo desta feature, conforme indicado pelo solicitante.
