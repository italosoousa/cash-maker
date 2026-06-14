# Feature Specification: Módulo de Relatórios — Relatório Mensal e Exportação CSV

**Feature Branch**: `[004-monthly-reports-export]`

**Created**: 2026-06-13

**Status**: Draft

**Input**: User description: "Módulo de Relatórios — relatório mensal e exportação CSV. A rota /reports existe mas é apenas um placeholder. Construir um dashboard de relatórios com visão mensal/anual, cards de resumo (receitas, despesas, saldo, taxa de economia), tabela de gastos por categoria, gráfico de receitas vs. despesas dos últimos 6 meses, gráfico de evolução do saldo, top 5 maiores despesas, exportação de transações do período em CSV (UTF-8 com BOM) e comparativo opcional com o período anterior."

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

### User Story 1 - Visão geral do mês selecionado (Priority: P1)

O usuário acessa a tela de relatórios, escolhe um mês e ano (por padrão, o
mês atual), e vê de imediato um resumo claro de quanto recebeu, quanto gastou,
qual foi o saldo do período e qual percentual da renda conseguiu economizar,
além de uma tabela mostrando como os gastos se distribuem entre as categorias
e quais foram as maiores despesas individuais do período.

**Why this priority**: É o valor central da feature — sem essa visão, a tela
continua sendo um placeholder. Esta história entrega, isoladamente, a resposta
à pergunta que motiva o usuário a abrir a tela de relatórios: "como foi meu
mês financeiramente?".

**Independent Test**: Acessar `/reports`, manter o mês/ano padrão (mês atual)
e confirmar que os cards de Total de Receitas, Total de Despesas, Saldo do
Período e Taxa de Economia exibem valores corretos, que a tabela de
categorias lista cada categoria com total gasto, percentual do total, número
de transações e ticket médio, e que a lista das 5 maiores despesas do período
é exibida com valor, descrição e categoria.

**Acceptance Scenarios**:

1. **Given** o usuário acessa `/reports` pela primeira vez, **When** a página
   carrega, **Then** o período selecionado é o mês e ano atuais e os dados
   correspondentes são exibidos.
2. **Given** o usuário possui transações de receita e despesa no mês
   selecionado, **When** os dados são carregados, **Then** os cards exibem o
   total de receitas, o total de despesas, o saldo (receitas menos despesas)
   e a taxa de economia (percentual da renda não gasto) do período.
3. **Given** o usuário possui despesas em múltiplas categorias no mês
   selecionado, **When** a tabela de categorias é exibida, **Then** cada
   linha mostra a categoria, o total gasto, o percentual em relação ao total
   de despesas, o número de transações e o valor médio por transação.
4. **Given** o usuário possui mais de 5 despesas no mês selecionado, **When**
   a seção de maiores despesas é exibida, **Then** apenas as 5 despesas de
   maior valor são listadas, cada uma com valor, descrição e categoria, em
   ordem decrescente de valor.
5. **Given** o usuário troca o mês ou ano selecionado, **When** a alteração é
   confirmada, **Then** todos os cards, tabelas e listas são atualizados para
   refletir o novo período, exibindo um estado de carregamento enquanto os
   novos dados são obtidos.
6. **Given** o usuário não possui nenhuma transação no período selecionado,
   **When** a página carrega, **Then** os cards exibem valores zerados e a
   tela apresenta uma indicação de que não há dados para o período, sem erro.

---

### User Story 2 - Tendências ao longo do tempo (Priority: P2)

O usuário visualiza, na mesma tela, como receitas e despesas evoluíram nos
últimos meses e como o saldo mudou mês a mês, permitindo identificar
tendências (por exemplo, gastos crescentes ou meses com saldo negativo) que
não ficam visíveis olhando apenas para um único mês.

**Why this priority**: Complementa a visão do mês isolado (User Story 1) com
contexto histórico, que é o segundo maior driver de valor de um módulo de
relatórios, mas depende da visão mensal já existir para fazer sentido na
tela.

**Independent Test**: Acessar `/reports` e confirmar que um gráfico compara
receitas e despesas dos últimos 6 meses e que outro gráfico mostra a evolução
do saldo mês a mês, ambos com os meses em ordem cronológica.

**Acceptance Scenarios**:

1. **Given** o usuário possui transações em pelo menos um dos últimos 6
   meses, **When** a tela de relatórios carrega, **Then** um gráfico exibe o
   total de receitas e o total de despesas de cada um dos últimos 6 meses,
   em ordem cronológica (do mais antigo para o mais recente).
2. **Given** o usuário possui transações em pelo menos um dos últimos 6
   meses, **When** a tela de relatórios carrega, **Then** um gráfico exibe a
   evolução do saldo mês a mês ao longo do mesmo intervalo.
3. **Given** um dos últimos 6 meses não possui nenhuma transação, **When** os
   gráficos são exibidos, **Then** esse mês aparece com valores zerados, sem
   quebrar a sequência cronológica do gráfico.

---

### User Story 3 - Exportação dos dados do período (Priority: P3)

O usuário exporta todas as transações do período selecionado em um arquivo
que pode abrir diretamente em uma planilha (ex.: Excel), para guardar,
compartilhar ou analisar os dados fora do sistema.

**Why this priority**: É uma funcionalidade de "saída de dados" valiosa, mas
secundária à visualização (User Stories 1 e 2) — o usuário só exporta depois
de já ter visto e decidido que quer levar aqueles dados para outro lugar.

**Independent Test**: Com um período que possua transações selecionado,
acionar o botão de exportar e confirmar que um arquivo é baixado diretamente
pelo navegador (sem abrir nova aba), contendo uma linha por transação do
período com data, descrição, categoria, tipo, valor e origem, e que o arquivo
abre corretamente (acentuação legível) em um editor de planilhas configurado
para português do Brasil.

**Acceptance Scenarios**:

1. **Given** o usuário está visualizando um período com transações, **When**
   ele aciona a exportação, **Then** um arquivo é baixado pelo navegador sem
   abrir uma nova aba, com nome que identifica claramente o mês e o ano do
   período exportado.
2. **Given** o arquivo exportado, **When** ele é aberto em um editor de
   planilhas configurado para português do Brasil, **Then** cada transação do
   período aparece em uma linha própria, com colunas de data, descrição,
   categoria, tipo (Receita ou Despesa), valor e origem, e caracteres
   acentuados são exibidos corretamente (sem corrupção de encoding).
3. **Given** o usuário está visualizando um período sem nenhuma transação,
   **When** ele aciona a exportação, **Then** o arquivo é baixado contendo
   apenas as colunas de cabeçalho, sem linhas de dados.

---

### User Story 4 - Comparação com o período anterior (Priority: P4)

O usuário ativa uma opção de comparação que mostra, ao lado de cada valor
principal (receitas, despesas, saldo, taxa de economia), a variação percentual
em relação ao mês anterior, com indicação visual de melhora ou piora.

**Why this priority**: Agrega contexto interpretativo aos números do mês
atual, mas é um refinamento sobre a visão já entregue pela User Story 1 — o
relatório mensal continua completo e útil sem essa comparação.

**Independent Test**: Ativar a opção de comparação com o período anterior em
um mês com dados no mês anterior, e confirmar que cada card de resumo passa a
exibir também a variação percentual frente ao mês anterior, com cor indicando
melhora ou piora.

**Acceptance Scenarios**:

1. **Given** o usuário está na tela de relatórios com a comparação
   desativada, **When** ele ativa a opção "Comparar com período anterior",
   **Then** cada card de resumo passa a exibir, além do valor do período
   atual, a variação percentual em relação ao mesmo indicador no período
   anterior.
2. **Given** a comparação está ativa, **When** um indicador melhora em
   relação ao período anterior (menos despesa ou mais receita/saldo/taxa de
   economia), **Then** a variação é exibida com uma indicação visual de
   melhora.
3. **Given** a comparação está ativa, **When** um indicador piora em relação
   ao período anterior (mais despesa ou menos receita/saldo/taxa de
   economia), **Then** a variação é exibida com uma indicação visual de
   piora.
4. **Given** a comparação está ativa e o período anterior não possui dados
   para um indicador, **When** a variação é calculada, **Then** o sistema
   exibe uma indicação de que não há base de comparação, em vez de um valor
   numérico de variação.
5. **Given** o usuário desativa a opção "Comparar com período anterior",
   **When** a alteração é aplicada, **Then** os cards voltam a exibir apenas
   os valores do período atual, sem variação.

---

### Edge Cases

- O que acontece quando o usuário seleciona um período totalmente sem
  transações? Cards exibem zero, tabela de categorias e lista de maiores
  despesas ficam vazias com mensagem indicativa, e os gráficos de tendência
  mostram o período com valores zerados.
- O que acontece quando o total de receitas do período é zero mas há
  despesas? A taxa de economia é exibida como indisponível/zero (não é
  calculada como divisão por zero) e o saldo do período é negativo.
- O que acontece quando há menos de 5 despesas no período? A lista de maiores
  despesas exibe apenas as despesas existentes, sem itens vazios.
- O que acontece quando descrições de transações contêm acentos, aspas ou
  vírgulas? A exportação CSV preserva os caracteres corretamente e não quebra
  a estrutura de colunas.
- O que acontece se o usuário trocar de período enquanto os dados ainda estão
  carregando? A requisição anterior é descartada e apenas os dados do período
  selecionado mais recentemente são exibidos.
- O que acontece com transações marcadas como excluídas (soft delete) do
  período? Elas não entram em nenhum cálculo, tabela, gráfico ou exportação
  do relatório (RN02).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE permitir ao usuário selecionar um mês e um ano
  para visualizar o relatório, com o mês e ano atuais como seleção padrão.
- **FR-002**: O sistema DEVE exibir, para o período selecionado, o total de
  receitas, o total de despesas, o saldo do período (receitas menos despesas)
  e a taxa de economia (percentual da renda não gasta).
- **FR-003**: O sistema DEVE exibir uma tabela com o resumo de gastos por
  categoria no período selecionado, contendo para cada categoria: total
  gasto, percentual em relação ao total de despesas, número de transações e
  valor médio por transação.
- **FR-004**: O sistema DEVE exibir as 5 maiores despesas do período
  selecionado, em ordem decrescente de valor, cada uma com valor, descrição e
  categoria.
- **FR-005**: O sistema DEVE exibir um gráfico comparando receitas e despesas
  totais dos últimos 6 meses, em ordem cronológica.
- **FR-006**: O sistema DEVE exibir um gráfico mostrando a evolução do saldo
  mês a mês ao longo dos últimos 6 meses.
- **FR-007**: O sistema DEVE permitir ao usuário exportar todas as transações
  do período selecionado em um arquivo que possa ser aberto em um editor de
  planilhas, com download iniciado diretamente no navegador.
- **FR-008**: O arquivo exportado DEVE conter, para cada transação, ao menos
  data, descrição, categoria, tipo (Receita/Despesa), valor e origem da
  transação, e DEVE preservar corretamente caracteres acentuados em
  português.
- **FR-009**: O nome do arquivo exportado DEVE identificar claramente o mês e
  o ano do período exportado.
- **FR-010**: O sistema DEVE oferecer uma opção para o usuário ativar ou
  desativar a comparação do período selecionado com o período imediatamente
  anterior.
- **FR-011**: Quando a comparação estiver ativa, o sistema DEVE exibir, para
  cada indicador de resumo (receitas, despesas, saldo, taxa de economia), a
  variação percentual em relação ao período anterior, com indicação visual de
  melhora ou piora.
- **FR-012**: O sistema DEVE exibir um indicador de carregamento enquanto os
  dados do relatório estão sendo obtidos, incluindo ao trocar o período
  selecionado.
- **FR-013**: O sistema DEVE exibir um estado vazio claro quando não houver
  transações no período selecionado, sem apresentar erro.
- **FR-014**: Todos os dados exibidos no relatório (cards, tabelas, gráficos e
  exportação) DEVEM considerar apenas as transações do usuário autenticado
  (RN03) e excluir transações marcadas como excluídas (RN02).
- **FR-015**: A taxa de economia DEVE ser calculada como o percentual da
  receita total do período que não foi gasto; quando a receita total do
  período for zero, o sistema DEVE exibir a taxa de economia como
  indisponível em vez de realizar uma divisão por zero.

### Key Entities *(include if feature involves data)*

- **Relatório Mensal**: Visão agregada das transações de um usuário em um
  mês/ano específico, composta por totais de receita, despesa, saldo, taxa de
  economia, resumo por categoria e maiores despesas.
- **Série de Tendência**: Sequência de totais mensais (receita, despesa,
  saldo) ao longo dos últimos meses, usada para os gráficos de tendência.
- **Resumo por Categoria**: Agregação das despesas de um período agrupadas
  por categoria, com total, percentual do total, contagem de transações e
  ticket médio.
- **Exportação de Período**: Representação tabular de todas as transações de
  um período selecionado, usada para gerar o arquivo de download.
- **Comparativo de Período**: Conjunto de variações percentuais entre os
  indicadores de resumo do período selecionado e os do período imediatamente
  anterior.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário consegue entender, em até 5 segundos após abrir
  `/reports`, quanto recebeu, quanto gastou e qual foi seu saldo no mês
  atual.
- **SC-002**: Um usuário consegue identificar suas 3 maiores categorias de
  gasto e suas 5 maiores despesas individuais do mês sem navegar para outra
  tela.
- **SC-003**: Trocar o período selecionado atualiza todo o conteúdo da tela
  (cards, tabela, gráficos e maiores despesas) sem necessidade de recarregar a
  página.
- **SC-004**: Um usuário consegue exportar os dados de qualquer período
  selecionado e abrir o arquivo resultante em um editor de planilhas em
  português sem ver caracteres corrompidos.
- **SC-005**: Ao ativar a comparação com o período anterior, 100% dos
  indicadores de resumo exibem uma variação (percentual ou indicação de "sem
  base de comparação"), nunca um espaço vazio ou erro.
- **SC-006**: Em um período sem nenhuma transação, a tela permanece
  utilizável (sem erros ou telas brancas) e comunica claramente a ausência de
  dados.

## Assumptions

- "Relatório mensal" considera o período de um mês civil completo (do
  primeiro ao último dia do mês), no fuso horário `America/Sao_Paulo`,
  conforme RN06.
- A opção de comparação com o período anterior inicia desativada por padrão.
- "Período anterior" é sempre o mês civil imediatamente anterior ao período
  selecionado, independentemente do ano (ex.: anterior a janeiro/2026 é
  dezembro/2025).
- A taxa de economia é definida como `(receitas - despesas) / receitas *
  100`; quando as despesas excedem as receitas, o valor é negativo, indicando
  que o usuário gastou mais do que recebeu.
- "Origem" da transação na exportação corresponde à forma como ela foi
  lançada (manual, gerada automaticamente por gasto fixo, ou importada de
  extrato/fatura bancária).
- Exportação em PDF, relatórios com filtros livres, gráficos com
  drill-down interativo e comparação com mais de um período anterior estão
  fora do escopo desta feature, podendo ser tratados em iterações futuras.
- A tela de relatórios é acessível apenas a usuários autenticados, seguindo o
  mesmo controle de acesso já aplicado às demais telas do painel.
