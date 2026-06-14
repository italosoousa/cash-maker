# Feature Specification: Orçamento por Categoria (Budget)

**Feature Branch**: `005-budget-by-category`

**Created**: 2026-06-13

**Status**: Draft

**Input**: User description: "Sistema de definição de orçamentos mensais por categoria com acompanhamento visual de progresso, alertas de limite e comparativo realizado vs. planejado."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Definir e acompanhar orçamento mensal por categoria (Priority: P1)

Como usuário, quero definir um limite de gasto mensal para cada categoria e
acompanhar, em tempo real, quanto já gastei em relação a esse limite, para que
eu saiba se estou dentro do planejado antes de fechar o mês.

**Why this priority**: É o núcleo da feature — sem definição e visualização do
limite vs. gasto real, não existe produto de orçamento. É também a
funcionalidade nº1 de retenção identificada na pesquisa de mercado.

**Independent Test**: Pode ser testado isoladamente acessando a tela de
Orçamento, definindo um valor para uma categoria e confirmando que o card
dessa categoria passa a exibir limite, gasto real, percentual utilizado e
barra de progresso coerentes com as transações existentes naquele mês.

**Acceptance Scenarios**:

1. **Given** uma categoria sem orçamento definido para o mês atual, **When** o
   usuário define um valor de limite via modal, **Then** a categoria passa a
   exibir um card com limite, gasto real, percentual utilizado, valor restante
   e barra de progresso na seção principal (saindo da seção "Sem orçamento").
2. **Given** uma categoria com orçamento definido e gastos registrados,
   **When** o usuário acessa a tela de Orçamento, **Then** o card exibe o
   gasto real recalculado a partir das transações do mês/ano selecionado.
3. **Given** o usuário está na tela de Orçamento, **When** ele troca o
   seletor de mês/ano, **Then** todos os cards (orçados, sem orçamento e
   resumo geral) são recalculados para o período selecionado.
4. **Given** uma categoria com orçamento já definido, **When** o usuário abre
   o modal de definição de orçamento para essa categoria, **Then** o campo de
   valor vem pré-preenchido com o valor atual e existe a opção de remover o
   orçamento.

---

### User Story 2 - Alertas visuais de limite de orçamento (Priority: P2)

Como usuário, quero ser avisado quando meus gastos em uma categoria se
aproximarem ou ultrapassarem o limite definido, para que eu possa ajustar meu
comportamento de consumo ainda durante o mês.

**Why this priority**: Sem alertas, o orçamento se torna apenas um painel
passivo que o usuário precisa lembrar de consultar. O alerta no momento do
lançamento da transação é o que transforma o orçamento em uma ferramenta de
controle ativo.

**Independent Test**: Pode ser testado de forma independente criando ou
editando uma transação de despesa em uma categoria com orçamento definido e
verificando que um aviso aparece quando o total da categoria no mês atinge
80% e outro quando ultrapassa 100% do limite — mesmo sem acessar a tela de
Orçamento.

**Acceptance Scenarios**:

1. **Given** uma categoria com orçamento de R$ 500,00 e gasto acumulado de
   R$ 380,00 no mês, **When** o usuário registra uma nova despesa de R$ 30,00
   nessa categoria (totalizando R$ 410,00 = 82%), **Then** o sistema exibe um
   aviso informando que o orçamento da categoria atingiu 80% do limite.
2. **Given** uma categoria com orçamento de R$ 500,00 e gasto acumulado de
   R$ 480,00 no mês, **When** o usuário registra uma nova despesa de R$ 50,00
   nessa categoria (totalizando R$ 530,00 = 106%), **Then** o sistema exibe um
   alerta informando que o orçamento da categoria foi ultrapassado.
3. **Given** uma categoria sem orçamento definido, **When** o usuário registra
   uma despesa nessa categoria, **Then** nenhum aviso de orçamento é exibido.
4. **Given** a tela de Orçamento, **When** uma categoria atinge 80% ou 100%+
   do limite, **Then** a barra de progresso reflete visualmente o estado
   (amarelo a partir de 80%, vermelho a partir de 100%) de forma consistente
   com os avisos exibidos na tela de transações.

---

### User Story 3 - Replicar orçamento do mês anterior (Priority: P3)

Como usuário, quero copiar de uma vez os orçamentos que defini no mês
anterior para o mês atual, para não precisar redigitar os mesmos valores
todos os meses.

**Why this priority**: É uma melhoria de conveniência que reduz fricção no
uso recorrente, mas o produto já entrega valor completo (US1 + US2) mesmo que
o usuário precise configurar manualmente todo mês.

**Independent Test**: Pode ser testado isoladamente definindo orçamentos em
um mês, navegando para o mês seguinte (sem orçamentos definidos), acionando
"Replicar orçamento do mês anterior" e confirmando que os valores do mês
anterior aparecem no mês atual.

**Acceptance Scenarios**:

1. **Given** o usuário definiu orçamentos para 3 categorias no mês anterior e
   nenhum orçamento no mês atual, **When** ele aciona "Replicar orçamento do
   mês anterior", **Then** as mesmas 3 categorias passam a ter orçamento no
   mês atual com os mesmos valores.
2. **Given** o usuário já definiu um orçamento para a categoria "Transporte"
   no mês atual com valor diferente do mês anterior, **When** ele aciona
   "Replicar orçamento do mês anterior", **Then** o orçamento de "Transporte"
   no mês atual permanece inalterado (não é sobrescrito).
3. **Given** o mês anterior não possui nenhum orçamento definido, **When** o
   usuário aciona "Replicar orçamento do mês anterior", **Then** o sistema
   informa que não há orçamentos para replicar e nenhuma alteração ocorre.

---

### Edge Cases

- O que acontece quando o usuário define um orçamento e depois exclui ou
  renomeia a categoria correspondente? (a exclusão de categoria com orçamento
  vinculado deve seguir as mesmas regras de proteção já existentes para
  categorias com transações vinculadas).
- Como o sistema trata uma categoria com orçamento definido mas sem nenhuma
  transação no mês (gasto real = R$ 0,00, 0% utilizado)?
- Como o sistema trata transações soft-deleted ao calcular o gasto real de
  uma categoria? (transações excluídas não devem contar para o progresso).
- O que acontece se o usuário tentar definir um orçamento com valor zero ou
  negativo, ou acima do limite máximo permitido (R$ 999.999,99)?
- Como o resumo geral (total orçado vs. total gasto) se comporta quando
  existem categorias sem orçamento definido — elas entram apenas no "total
  gasto" ou ficam totalmente fora do resumo?
- O que acontece quando o usuário muda o mês/ano para um período futuro sem
  transações e sem orçamentos definidos?
- O que acontece se o usuário tentar remover um orçamento que está sendo
  exibido com 100%+ de utilização — a categoria deve voltar para a seção "Sem
  orçamento" mantendo o histórico de gastos já realizados?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST permitir que o usuário defina um valor de limite
  mensal de gasto para qualquer categoria sua (padrão ou personalizada).
- **FR-002**: O sistema MUST calcular o gasto real de cada categoria com base
  nas transações de despesa não excluídas (soft delete) do usuário no
  mês/ano selecionado.
- **FR-003**: O sistema MUST exibir, para cada categoria com orçamento
  definido, o limite, o gasto real, o percentual utilizado e o valor restante
  (ou valor excedido, quando o gasto superar o limite).
- **FR-004**: O sistema MUST exibir uma barra de progresso por categoria com
  três estados visuais: dentro do orçamento (0–79% do limite), próximo do
  limite (80–99%) e orçamento ultrapassado (100% ou mais), usando as cores de
  status do design system (nunca cores Tailwind genéricas).
- **FR-005**: O sistema MUST agrupar separadamente as categorias sem
  orçamento definido para o período selecionado, em uma seção "Sem
  orçamento".
- **FR-006**: O sistema MUST permitir que o usuário crie, edite ou remova o
  orçamento de uma categoria para o mês/ano selecionado.
- **FR-007**: O sistema MUST exibir um resumo geral do período selecionado
  com o total orçado e o total gasto entre todas as categorias com orçamento
  definido.
- **FR-008**: O sistema MUST permitir que o usuário selecione o mês/ano de
  referência para visualização e edição de orçamentos, com o mês atual como
  padrão.
- **FR-009**: O sistema MUST permitir que o usuário replique, com uma única
  ação, todos os orçamentos definidos no mês anterior para o mês selecionado,
  sem sobrescrever orçamentos já existentes no mês de destino.
- **FR-010**: O sistema MUST validar que o valor do orçamento seja positivo e
  não exceda R$ 999.999,99, exibindo mensagem de erro clara caso a validação
  falhe.
- **FR-011**: O sistema MUST exibir um aviso ao usuário quando, ao criar ou
  editar uma transação, o gasto acumulado de uma categoria atingir 80% do
  orçamento definido para o mês correspondente.
- **FR-012**: O sistema MUST exibir um alerta ao usuário quando, ao criar ou
  editar uma transação, o gasto acumulado de uma categoria ultrapassar 100%
  do orçamento definido para o mês correspondente.
- **FR-013**: O sistema MUST garantir que cada usuário visualize, defina e
  edite apenas os orçamentos vinculados às suas próprias categorias e
  transações (isolamento de dados).
- **FR-014**: O sistema MUST persistir, para cada combinação de
  usuário/categoria/mês/ano, no máximo um orçamento (definir um novo valor
  para o mesmo período atualiza o orçamento existente em vez de criar um
  duplicado).

### Key Entities

- **Orçamento (Budget)**: representa o limite de gasto mensal definido pelo
  usuário para uma categoria específica em um determinado mês/ano. Atributos
  principais: categoria associada, valor do limite, mês, ano, usuário
  proprietário. Relaciona-se com **Categoria** (1 orçamento por categoria por
  mês/ano) e, indiretamente, com **Transação** (para cálculo do gasto real).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário consegue definir o orçamento mensal de uma categoria
  em menos de 30 segundos a partir da tela de Orçamento.
- **SC-002**: 100% dos cards de categoria exibem o percentual utilizado e a
  cor de progresso correspondente ao estado correto (0–79% / 80–99% /
  100%+), refletindo com precisão o gasto real registrado.
- **SC-003**: Após registrar uma transação que leva uma categoria a atingir
  80% ou ultrapassar 100% do orçamento, o usuário recebe o aviso
  correspondente na mesma interação, sem necessidade de navegar para outra
  tela.
- **SC-004**: A ação "Replicar orçamento do mês anterior" reproduz
  corretamente todos os orçamentos elegíveis do mês anterior em uma única
  ação, preservando 100% dos orçamentos já existentes no mês atual.
- **SC-005**: Trocar o mês/ano selecionado atualiza todos os cards (orçados,
  sem orçamento e resumo geral) de forma consistente, sem exibir dados de
  outro período.

## Assumptions

- Orçamentos são exclusivamente mensais; orçamento semanal, anual ou
  zero-based não fazem parte deste escopo.
- Orçamentos são definidos no nível de categoria; subcategorias não são
  suportadas.
- O cálculo de gasto real considera apenas transações de despesa visíveis
  (não soft-deleted) do usuário no mês/ano de referência.
- As categorias elegíveis para orçamento são todas as categorias do usuário
  (padrão e personalizadas), incluindo "Outros".
- A notificação de orçamento atingido/ultrapassado por e-mail é tratada por
  uma feature de notificações separada; este escopo cobre apenas os avisos
  exibidos durante o uso do sistema (tela de transações e tela de orçamento).
- "Replicar orçamento do mês anterior" considera o mês imediatamente anterior
  ao mês/ano selecionado na tela.
