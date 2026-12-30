# Fokus

Aplicativo de gerenciamento de tempo e tarefas baseado na técnica Pomodoro, voltado para foco profundo, disciplina diária e trabalho offline resiliente.

## Language

### Ciclos e Temporização

**Ciclo de Foco (Pomodoro)**:
Bloco contínuo e cronometrado de tempo dedicado à realização de uma **Tarefa do Foco** sem interrupções externas.
_Avoid_: Tempo total, tarefa, cronômetro geral

**Pausa Curta**:
Período breve de descanso intercalado imediatamente após um **Ciclo de Foco (Pomodoro)** para recuperação cognitiva imediata.
_Avoid_: Pausa longa, intervalo livre, encerramento de sessão

**Pausa Longa**:
Intervalo estendido de repouso acionado após completar o **Intervalo de Pausa Longa** na **Série de Focos** para restauração mental profunda.
_Avoid_: Pausa curta, fim do expediente, folga

**Intervalo de Pausa Longa**:
Meta configurável de **Ciclos de Foco (Pomodoro)** na **Série de Focos** necessária para acionar uma **Pausa Longa** no lugar da **Pausa Curta**.
_Avoid_: Duração da pausa, tempo total de trabalho

**Emendar Ciclos (Ciclos Contínuos)**:
Modo operacional em que a **Transição de Ciclo** encadeia automaticamente **Ciclos de Foco (Pomodoro)** e pausas sem acionamento manual do usuário.
_Avoid_: Reprodução contínua, timer infinito, piloto automático

**Série de Focos**:
Sequência de **Ciclos de Foco (Pomodoro)** contada até a **Pausa Longa**; continua após a meia-noite se o último foco terminou há até 2 horas, reiniciando no dia novo depois disso.
_Avoid_: Contador do dia, sequência (streak), plano de ciclos

**Plano de Ciclos**:
Sequência ordenada de **Segmentos Planejados** de foco e descanso estruturada para guiar uma sessão contínua.
_Avoid_: Lista de tarefas, agendamento de calendário, alarme avulso

**Segmento Planejado**:
Fração individual dentro de um **Plano de Ciclos** com tipo de atividade e **Projeção de Término** previamente calculados.
_Avoid_: Tarefa avulsa, intervalo flexível

**Projeção de Término**:
Instante exato no tempo em que um **Segmento Planejado** ou **Ciclo de Foco (Pomodoro)** deve ser concluído, servindo de referência horária para o término do bloco.
_Avoid_: Contagem regressiva local, atraso acumulado

**Transição de Ciclo**:
Passagem automática do temporizador ao zerar para o próximo segmento recomendado (contínua até o fim do **Plano de Ciclos** com **Emendar Ciclos (Ciclos Contínuos)** ativo por padrão, ou pausada pronta para iniciar quando desligado).
_Avoid_: Reset forçado, reinício automático indesejado, zeramento cego

**Ciclo Pausado**:
Estado de um **Ciclo de Foco (Pomodoro)** ou pausa interrompido no meio, preservando o tempo já decorrido para contabilização no **Tempo Focado** quando retomado e descartado por **Pular Fase**.
_Avoid_: Ciclo concluído, pronto, pular fase

**Pular Fase**:
Ação manual que encerra o segmento atual sem concluí-lo e posiciona o temporizador pausado com duração cheia na fase seguinte da **Série de Focos**; um foco pulado não conta como concluído.
_Avoid_: Trocar aba, concluir ciclo, transição de ciclo

### Gestão de Tarefas

**Tarefa**:
Item concreto de trabalho cadastrado pelo usuário com descrição, estado de conclusão e **Focos da Tarefa**.
_Avoid_: Ciclo de foco, projeto, compromisso de agenda

**Tarefa do Foco**:
**Tarefa** única e prioritária selecionada para receber o crédito de **Focos da Tarefa** e **Tempo por Tarefa** durante o **Ciclo de Foco (Pomodoro)** ativo.
_Avoid_: Tarefa pendente, tarefa geral, backlog

**Focos da Tarefa**:
Contador cumulativo de **Ciclos de Foco (Pomodoro)** finalizados com sucesso no âmbito de uma **Tarefa** específica.
_Avoid_: Minutos corridos, pontuação, pomodoros concluídos

### Estatísticas e Histórico

**Histórico de 1 Ano**:
Registro cumulativo que consolida diariamente **Tempo Focado**, **Contador do Dia** e **Tempo por Tarefa** em uma janela contínua de até 365 dias.
_Avoid_: Log bruto, backup permanente, estatística volátil

**Tempo Focado**:
Volume total de minutos dedicados a **Ciclos de Foco (Pomodoro)** concluídos com sucesso em um dia ou período do **Histórico de 1 Ano**.
_Avoid_: Tempo decorrido com app aberto, tempo ocioso, horas de trabalho totais

**Sequência (Streak)**:
Número de dias consecutivos em que o usuário concluiu ao menos um **Ciclo de Foco (Pomodoro)** completo no **Histórico de 1 Ano**.
_Avoid_: Total de pomodoros, frequência semanal, pontuação de hábito

**Contador do Dia**:
Total de **Ciclos de Foco (Pomodoro)** concluídos na data corrente, acompanhado frente à **Meta Diária de Foco** e exibido no **Widget da Tela Inicial**.
_Avoid_: Sequência, meta diária de foco

**Meta Diária de Foco**:
Quantidade configurável de **Ciclos de Foco (Pomodoro)** pretendida para um dia, comparada ao **Contador do Dia** no histórico mensal.
_Avoid_: Contador do dia, sequência

**Tempo por Tarefa**:
Consolidação de focos e **Tempo Focado** por **Tarefa** em um período do **Histórico de 1 Ano** (focos sem tarefa ou de tarefas excluídas preservam o registro agrupado).
_Avoid_: Focos da tarefa (o total acumulado na própria tarefa)

**Backup**:
Arquivo portátil com configurações, **Tarefas** e **Histórico de 1 Ano** exportado e restaurado pelo usuário; restaurar substitui configurações e mescla tarefas e histórico sem duplicar.
_Avoid_: Sincronização, nuvem, conta

### Sistema e Alertas

**Widget da Tela Inicial**:
Cartão compacto nativo na tela inicial do sistema que exibe a fase atual, o temporizador e o **Contador do Dia** frente à **Meta Diária de Foco**.
_Avoid_: Live Activity, notificação contínua

**Atividade ao Vivo (Live Activity)**:
Apresentação planejada em tempo real do **Ciclo de Foco (Pomodoro)** ativo na Dynamic Island e Tela de Bloqueio do iOS sem abrir o aplicativo.
_Avoid_: Widget de tela inicial, push remoto, alerta pop-up

**Notificação Fixa (Ongoing Notification)**:
Aviso persistente exibido no Android durante um ciclo ativo para manter a **Projeção de Término** acessível sem interrupções sonoras contínuas.
_Avoid_: Notificação descartável, alarme invasivo, toast efêmero

**Alarme de Conclusão de Ciclo**:
Alerta sonoro e háptico disparado no término de um **Ciclo de Foco (Pomodoro)** ou pausa, tanto dentro da **Janela de Alerta em Primeiro Plano** quanto via agendamento em segundo plano.
_Avoid_: Bipe contínuo, som de clique, notificação genérica sem áudio

**Sons Distintos de Ciclo**:
Configuração auditiva do **Alarme de Conclusão de Ciclo** que diferencia o término de um **Ciclo de Foco (Pomodoro)** do término de uma pausa por assinaturas sonoras próprias.
_Avoid_: Sons personalizados, toques do sistema, ringtone

**Canal de Notificação**:
Política do sistema operacional que controla a entrega visual, sonora e tátil do **Alarme de Conclusão de Ciclo** e da **Notificação Fixa (Ongoing Notification)**.
_Avoid_: Som interno do aplicativo, grupo de tarefas

**Ciclo Sem Vibração**:
Perfil do **Alarme de Conclusão de Ciclo** que mantém o áudio de término e desativa apenas as pulsações táteis nas trocas de fase.
_Avoid_: Não perturbe geral, modo silencioso sem som

**Janela de Alerta em Primeiro Plano**:
Intervalo máximo de tolerância após a **Projeção de Término** em que o **Alarme de Conclusão de Ciclo** em primeiro plano ainda é disparado como oportuno.
_Avoid_: Alarme atrasado, repetição de alerta, janela de vibração isolada
