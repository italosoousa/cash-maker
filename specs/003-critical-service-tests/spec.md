# Feature Specification: Suite de Testes Automatizados — Regras de Negócio Críticas

**Feature Branch**: `[003-critical-service-tests]`

**Created**: 2026-06-13

**Status**: Draft

**Input**: User description: "Suite de testes automatizados — cobertura das regras de negócio críticas. O projeto tem Jest + Supertest configurados mas zero testes escritos. Para um sistema financeiro com cálculo de saldo, cron automático e soft delete, isso é risco alto. Esta feature cria a cobertura mínima viável: suites de teste para os 5 serviços mais críticos (transações, gastos fixos, categorias, planos de poupança e autenticação), cobrindo saldo, soft delete, isolamento por usuário, filtros, geração automática de transações por cron, exclusão protegida de categorias, status de progresso de planos de poupança e fluxo de autenticação."

## User Scenarios & Testing *(mandatory)*

<!--
  IMPORTANT: User stories should be PRIORITIZED as user journeys ordered by importance.
  Each user story/journey must be INDEPENDENTLY TESTABLE - meaning if you implement just ONE of them,
  you should still have a viable MVP (Minimum Viable Product) that delivers value.

  Assign priorities (P1, P2, P3, etc.) to each story, where P1 is the most critical.
  Think of each story as a standalone slice of functionality that can be:
  - Developed independently
  - Tested independently
  - Deployed independently
  - Demonstrated to users independently
-->

### User Story 1 - Confiança no cálculo de saldo e isolamento de dados (Priority: P1)

A equipe de desenvolvimento precisa ter confiança de que o saldo de cada
usuário (receitas menos despesas), o histórico de transações e os filtros
aplicados (período, categoria, tipo, paginação) sempre retornam o resultado
correto, mesmo após alterações futuras no código. Toda transação marcada como
excluída (soft delete) não deve aparecer no saldo nem em listagens, e nenhum
usuário pode visualizar dados financeiros de outro usuário.

**Why this priority**: Esta é a regra de negócio com maior impacto financeiro
direto — um erro de cálculo de saldo ou uma falha de isolamento entre usuários
compromete a confiança no produto inteiro e pode expor dados financeiros de
um usuário a outro. É a base sobre a qual todas as demais funcionalidades do
sistema (dashboard, relatórios, planos) se apoiam.

**Independent Test**: Executar a suíte de testes do serviço de transações de
forma isolada (sem depender de outras suítes) e confirmar que todos os
cenários de saldo, soft delete, isolamento por usuário e filtros passam.

**Acceptance Scenarios**:

1. **Given** um usuário com receitas e despesas lançadas em um período,
   **When** o saldo do período é calculado, **Then** o resultado é igual à
   soma das receitas menos a soma das despesas daquele usuário naquele
   período.
2. **Given** uma transação marcada com data de exclusão (soft delete),
   **When** a listagem de transações ou o cálculo de saldo é executado,
   **Then** essa transação não aparece na listagem nem é somada ao saldo.
3. **Given** transações pertencentes a dois usuários diferentes, **When** as
   transações de um usuário são consultadas, **Then** nenhuma transação do
   outro usuário é retornada.
4. **Given** transações em múltiplas categorias, tipos (receita/despesa) e
   datas, **When** filtros de categoria, tipo ou período são aplicados,
   **Then** apenas as transações que atendem a todos os critérios são
   retornadas.
5. **Given** uma lista de transações maior que o tamanho de página,
   **When** uma consulta paginada é feita com determinado offset e limite,
   **Then** apenas o subconjunto correspondente é retornado, na ordem
   esperada.

---

### User Story 2 - Confiabilidade da geração automática de gastos fixos (Priority: P2)

A equipe de desenvolvimento precisa garantir que a rotina automática
(executada diariamente) que gera transações a partir de gastos fixos
recorrentes funcione de forma previsível: gera transações apenas para gastos
ativos e dentro do período de vigência, nunca duplica uma transação no mesmo
dia, e não deixa o banco em estado parcial caso algo falhe no meio do
processo.

**Why this priority**: Esta rotina roda sem intervenção humana todos os dias.
Um erro aqui (duplicação de lançamentos, geração para gastos inativos ou
geração fora do período de vigência) corrompe silenciosamente o histórico
financeiro do usuário e é difícil de detectar e corrigir depois, pois afeta
diretamente o saldo coberto pela User Story 1.

**Independent Test**: Executar a suíte de testes do serviço de gastos fixos de
forma isolada e confirmar que os cenários de geração, não-duplicação,
atomicidade e janela de vigência (início futuro / fim passado) passam.

**Acceptance Scenarios**:

1. **Given** um gasto fixo ativo e dentro do período de vigência, **When** a
   rotina automática diária é executada, **Then** uma nova transação
   correspondente é criada, identificada como gerada automaticamente.
2. **Given** um gasto fixo marcado como inativo, **When** a rotina automática
   diária é executada, **Then** nenhuma transação é criada para esse gasto.
3. **Given** um gasto fixo cuja transação do dia já foi gerada, **When** a
   rotina automática diária é executada novamente, **Then** nenhuma
   transação duplicada é criada.
4. **Given** um lote de gastos fixos a processar onde a geração de uma
   transação falha, **When** a rotina automática é executada, **Then**
   nenhuma transação do lote é persistida (a operação é revertida por
   completo).
5. **Given** um gasto fixo com data de início no futuro, **When** a rotina
   automática é executada antes dessa data, **Then** nenhuma transação é
   gerada para esse gasto.
6. **Given** um gasto fixo com data de fim no passado, **When** a rotina
   automática é executada após essa data, **Then** nenhuma nova transação é
   gerada para esse gasto.

---

### User Story 3 - Segurança do fluxo de autenticação (Priority: P3)

A equipe de desenvolvimento precisa garantir que o cadastro e o login de
usuários protejam credenciais adequadamente (senha nunca armazenada em texto
puro), tratem tentativas de cadastro duplicado e de login com credenciais
inválidas sem expor informações sensíveis, e que rotas protegidas neguem
acesso a requisições sem sessão válida.

**Why this priority**: Falhas de autenticação comprometem a segurança de
todos os dados financeiros do usuário. É um requisito de segurança
fundamental, mas depende de menos lógica de negócio específica do domínio
financeiro do que as duas histórias anteriores, por isso vem em terceiro
lugar.

**Independent Test**: Executar a suíte de testes do serviço de autenticação de
forma isolada e confirmar que os cenários de hashing de senha, cadastro
duplicado, login válido/inválido e acesso negado sem sessão passam.

**Acceptance Scenarios**:

1. **Given** os dados de um novo usuário, **When** o cadastro é realizado,
   **Then** a senha é armazenada de forma irreversível (hash com fator de
   custo adequado), nunca em texto puro.
2. **Given** um e-mail já cadastrado, **When** um novo cadastro é tentado com
   o mesmo e-mail, **Then** o sistema retorna um erro indicando que o e-mail
   já está em uso, sem criar um novo registro.
3. **Given** credenciais corretas de um usuário existente, **When** o login é
   realizado, **Then** uma sessão válida é retornada para esse usuário.
4. **Given** uma senha incorreta para um usuário existente, **When** o login
   é tentado, **Then** o sistema retorna um erro genérico, sem indicar se o
   problema foi o e-mail ou a senha.
5. **Given** uma requisição a uma rota protegida sem sessão válida, **When** a
   requisição é processada, **Then** o sistema nega o acesso (não autorizado).

---

### User Story 4 - Proteção contra exclusão indevida de categorias (Priority: P4)

A equipe de desenvolvimento precisa garantir que categorias padrão do sistema
e categorias com transações vinculadas não possam ser excluídas, que
categorias padrão sejam visíveis para todos os usuários, e que categorias
personalizadas sejam visíveis apenas para quem as criou.

**Why this priority**: Uma exclusão indevida de categoria quebraria a
integridade referencial das transações já lançadas (RN04) e violaria o
isolamento de dados entre usuários. É um risco real, porém de menor frequência
de uso que as três histórias anteriores — por isso prioridade P4.

**Independent Test**: Executar a suíte de testes do serviço de categorias de
forma isolada e confirmar que os cenários de proteção contra exclusão e
visibilidade por usuário passam.

**Acceptance Scenarios**:

1. **Given** uma categoria padrão do sistema, **When** uma tentativa de
   exclusão é feita, **Then** o sistema rejeita a operação com um erro
   apropriado.
2. **Given** uma categoria personalizada com transações vinculadas, **When**
   uma tentativa de exclusão é feita, **Then** o sistema rejeita a operação
   com um erro apropriado.
3. **Given** uma categoria personalizada sem nenhuma transação vinculada,
   **When** uma tentativa de exclusão é feita, **Then** a categoria é
   excluída com sucesso.
4. **Given** as categorias padrão do sistema, **When** qualquer usuário
   consulta suas categorias, **Then** todas as categorias padrão aparecem na
   lista.
5. **Given** uma categoria personalizada criada por um usuário, **When** um
   segundo usuário consulta suas próprias categorias, **Then** essa categoria
   personalizada não aparece na lista do segundo usuário.

---

### User Story 5 - Confiabilidade do status e histórico dos planos de poupança (Priority: P5)

A equipe de desenvolvimento precisa garantir que o status de progresso de um
plano de poupança ("em dia", "atrasado", "concluído") seja sempre calculado a
partir dos dados atuais (nunca armazenado de forma desatualizada), e que o
histórico mensal de evolução de cada plano (snapshots) não permita duplicatas
para o mesmo mês/ano e seja sempre retornado em ordem cronológica.

**Why this priority**: Planos de poupança são uma funcionalidade de
acompanhamento e motivação, sem o mesmo impacto financeiro direto de saldo,
cron de gastos fixos ou autenticação — por isso é a última das cinco
prioridades, ainda que continue sendo uma regra de negócio crítica a ser
coberta.

**Independent Test**: Executar a suíte de testes do serviço de planos de
poupança de forma isolada e confirmar que os cenários de cálculo de status,
não-persistência do status e integridade/ordenação dos snapshots passam.

**Acceptance Scenarios**:

1. **Given** um plano de poupança cujos aportes estão alinhados com o prazo
   estabelecido, **When** o status do plano é consultado, **Then** o status
   retornado é "em dia".
2. **Given** um plano de poupança cujos aportes estão abaixo do necessário
   para atingir a meta no prazo, **When** o status do plano é consultado,
   **Then** o status retornado é "atrasado".
3. **Given** um plano de poupança cujo valor acumulado atingiu ou superou a
   meta, **When** o status do plano é consultado, **Then** o status retornado
   é "concluído".
4. **Given** o mesmo plano de poupança consultado em momentos diferentes,
   **When** os dados subjacentes (aportes, datas) não mudam entre as
   consultas, **Then** o status retornado é sempre recalculado a partir dos
   dados atuais e nunca lido de um valor previamente salvo.
5. **Given** um snapshot mensal já registrado para um plano em determinado
   mês e ano, **When** uma tentativa de registrar outro snapshot para o mesmo
   plano, mês e ano é feita, **Then** o sistema rejeita a duplicata.
6. **Given** snapshots de um plano registrados em meses/anos diferentes,
   **When** o histórico de evolução é consultado, **Then** os snapshots são
   retornados em ordem cronológica (do mais antigo para o mais recente).

---

### Edge Cases

- O que acontece quando um usuário não possui nenhuma transação no período
  consultado? O saldo deve ser zero e a listagem deve retornar vazia, sem
  erro.
- O que acontece quando uma transação não possui categoria associada? Ela deve
  ser tratada como pertencente à categoria padrão "Outros".
- O que acontece quando a rotina automática de gastos fixos é executada em um
  dia em que nenhum gasto fixo está com vencimento? Nenhuma transação deve ser
  criada e a execução deve concluir normalmente.
- O que acontece quando um plano de poupança não possui prazo definido (sem
  data-limite)? O status "atrasado" não se aplica; o plano é "em dia" ou
  "concluído" conforme o valor acumulado.
- O que acontece quando offset/limite de paginação excedem o total de
  registros existentes? Uma lista vazia é retornada, sem erro.
- O que acontece quando dois usuários tentam excluir, simultaneamente,
  categorias com o mesmo nome mas pertencentes a contas diferentes? Cada
  exclusão é avaliada apenas no contexto do usuário dono da categoria.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE possuir testes automatizados que validem o
  cálculo de saldo (receitas menos despesas) por usuário e por período.
- **FR-002**: O sistema DEVE possuir testes automatizados que validem que
  transações com exclusão lógica (soft delete) preenchida não aparecem em
  listagens nem são incluídas no cálculo de saldo.
- **FR-003**: O sistema DEVE possuir testes automatizados que validem o
  isolamento de dados entre usuários para transações, categorias e planos de
  poupança — nenhum dado de um usuário deve ser retornado para outro.
- **FR-004**: O sistema DEVE possuir testes automatizados que validem os
  filtros de listagem de transações por categoria, tipo (receita/despesa) e
  período (intervalo de datas).
- **FR-005**: O sistema DEVE possuir testes automatizados que validem a
  paginação de listagens (offset e limite) retornando o subconjunto correto
  de registros.
- **FR-006**: O sistema DEVE possuir testes automatizados que validem que a
  rotina automática de gastos fixos gera transações apenas para gastos
  ativos e dentro do período de vigência (após a data de início e antes da
  data de fim, quando definida).
- **FR-007**: O sistema DEVE possuir testes automatizados que validem que a
  rotina automática de gastos fixos não gera transações duplicadas para o
  mesmo gasto fixo no mesmo dia.
- **FR-008**: O sistema DEVE possuir testes automatizados que validem que, se
  a geração de uma transação falhar durante a execução da rotina automática,
  nenhuma transação do lote é persistida (operação tudo-ou-nada).
- **FR-009**: O sistema DEVE possuir testes automatizados que validem que
  categorias do sistema (padrão) e categorias com transações vinculadas não
  podem ser excluídas.
- **FR-010**: O sistema DEVE possuir testes automatizados que validem que
  categorias personalizadas sem transações vinculadas podem ser excluídas com
  sucesso.
- **FR-011**: O sistema DEVE possuir testes automatizados que validem a
  visibilidade de categorias: categorias padrão visíveis para todos os
  usuários, categorias personalizadas visíveis apenas para o usuário que as
  criou.
- **FR-012**: O sistema DEVE possuir testes automatizados que validem o
  cálculo do status de um plano de poupança ("em dia", "atrasado",
  "concluído") com base nos dados atuais de aportes, prazo e meta.
- **FR-013**: O sistema DEVE possuir testes automatizados que validem que o
  status do plano de poupança nunca é lido de um valor armazenado, sendo
  sempre recalculado a partir dos dados correntes.
- **FR-014**: O sistema DEVE possuir testes automatizados que validem que não
  é possível registrar mais de um snapshot mensal para o mesmo plano de
  poupança no mesmo mês e ano.
- **FR-015**: O sistema DEVE possuir testes automatizados que validem que o
  histórico de snapshots de um plano de poupança é retornado em ordem
  cronológica.
- **FR-016**: O sistema DEVE possuir testes automatizados que validem que a
  senha de um novo usuário é armazenada de forma irreversível (hash), nunca
  em texto puro.
- **FR-017**: O sistema DEVE possuir testes automatizados que validem que uma
  tentativa de cadastro com e-mail já existente é rejeitada com um erro
  apropriado, sem criar um novo registro.
- **FR-018**: O sistema DEVE possuir testes automatizados que validem que um
  login com credenciais corretas retorna uma sessão válida e que um login com
  senha incorreta retorna um erro genérico, sem indicar qual campo está
  incorreto.
- **FR-019**: O sistema DEVE possuir testes automatizados que validem que
  requisições a rotas protegidas sem sessão válida são negadas.
- **FR-020**: Os testes automatizados desta suíte DEVEM ser executáveis sem
  depender de uma instância real de banco de dados.
- **FR-021**: Cada teste automatizado desta suíte DEVE poder ser executado de
  forma independente, sem depender da execução ou do resultado de outro
  teste.
- **FR-022**: A suíte completa de testes desta feature DEVE ser executável
  por um único comando e concluir sem erros quando o comportamento do sistema
  está correto.

### Key Entities *(include if feature involves data)*

- **Transação**: Lançamento financeiro de receita ou despesa, pertencente a
  um usuário e a uma categoria, com data, valor, tipo, origem (manual ou
  automática) e marca opcional de exclusão lógica.
- **Categoria**: Agrupador de transações, podendo ser padrão do sistema
  (compartilhada entre usuários, protegida contra exclusão) ou personalizada
  (pertencente a um único usuário).
- **Gasto Fixo**: Despesa ou receita recorrente configurada por um usuário,
  com frequência, período de vigência (início e, opcionalmente, fim) e estado
  ativo/inativo, usada como origem para geração automática de transações.
- **Plano de Poupança**: Meta de economia de um usuário, com valor-alvo, valor
  acumulado e prazo opcional, cujo status de progresso é derivado em tempo
  real.
- **Snapshot de Plano de Poupança**: Registro do valor acumulado de um plano
  de poupança em um mês/ano específico, usado para compor o histórico de
  evolução.
- **Usuário**: Pessoa cadastrada no sistema, dona de suas transações,
  categorias personalizadas e planos de poupança, autenticada via credenciais
  próprias.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: As cinco regras de negócio críticas (cálculo de saldo, soft
  delete, geração automática de gastos fixos, proteção de categorias e status
  de planos de poupança, e fluxo de autenticação) passam a ter cobertura de
  testes automatizados onde hoje não existe nenhuma.
- **SC-002**: A suíte de testes completa desta feature é executada do início
  ao fim sem falhas em um único comando, em um ambiente sem acesso a banco de
  dados real.
- **SC-003**: A cobertura de código dos cinco serviços críticos atinge no
  mínimo 70%.
- **SC-004**: Cada teste pode ser executado isoladamente (individualmente ou
  em qualquer ordem) e produz o mesmo resultado, sem efeitos colaterais entre
  testes.
- **SC-005**: Uma alteração que quebre uma das regras de negócio cobertas
  (por exemplo, incluir uma transação excluída no saldo, ou permitir exclusão
  de uma categoria padrão) faz a suíte de testes falhar, sinalizando o
  problema antes de chegar a produção.

## Assumptions

- As regras de negócio descritas no briefing do projeto (saldo líquido,
  soft delete, isolamento por usuário, categorias padrão, geração automática
  de gastos fixos, fusos horários) são a referência de comportamento esperado
  a ser validada pelos testes.
- "Os 5 serviços mais críticos" correspondem às camadas de serviço de
  transações, gastos fixos, categorias, planos de poupança (incluindo
  snapshots) e autenticação — mesmo que a lógica de autenticação hoje esteja
  distribuída em outros módulos, ela deve ser exercitada por esta suíte.
- Testes usam dados e dependências simuladas (sem acesso à rede ou a um banco
  de dados real), de forma que possam ser executados em qualquer ambiente,
  incluindo pipelines de integração contínua.
- A meta de cobertura de 70% se aplica ao conjunto dos cinco serviços
  críticos listados, não necessariamente a cada arquivo individualmente.
- Esta feature cobre apenas os cinco serviços listados; outros serviços do
  sistema (ex.: dashboard, importação bancária) permanecem fora do escopo
  desta suíte mínima.
