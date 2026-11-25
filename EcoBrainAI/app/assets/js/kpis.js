/* ============================================================
   KPIS.JS — Progresso das tarefas e atualização dos indicadores
   ------------------------------------------------------------
   Duas responsabilidades:
   1) EB_tasksProgress(tasks): calcula percentuais de conclusão
      (geral e por área: energia/processo/manutenção/gestão).
   2) EB_updateKPIs(): usa esse cálculo para atualizar a tela
      (barra de progresso, lista por área) e também atualiza o
      resumo de tarefas na aba "Relatório".

   Ambas são expostas em "window" porque outros arquivos (utils.js,
   storage.js, tasks.js, main.js) chamam elas depois de qualquer
   mudança nos dados (calcular de novo, marcar tarefa, carregar
   projeto salvo etc.) para manter a tela sempre sincronizada.
   ============================================================ */

/**
 * EB_tasksProgress(tasks) — recebe a lista de tarefas (com "done"
 * true/false) e devolve um resumo:
 *   overall     → % geral de conclusão
 *   done/total  → contagem geral
 *   byGroup     → quantas tarefas concluídas em cada área
 *   counts      → quantas tarefas existem em cada área (total)
 */
function EB_tasksProgress(tasks) {
  const total = tasks.length || 1; // evita divisão por zero se não houver tarefas
  const done = tasks.filter((t) => t.done).length;
  const overall = Math.round((done / total) * 100);

  const byGroup = { energia: 0, processo: 0, manutencao: 0, gestao: 0 };
  const counts = { energia: 0, processo: 0, manutencao: 0, gestao: 0 };

  // Em vez de reprocessar a lista "tasks", varremos o DOM diretamente:
  // cada grupo (.group) tem um atributo data-area que diz a qual área
  // pertence, e dentro dele contamos quantos checkboxes existem e
  // quantos estão marcados.
  document.querySelectorAll('#taskAccordion .group').forEach((g) => {
    const area = g.dataset.area;
    const items = Array.from(g.querySelectorAll('.task-item input'));
    counts[area] += items.length;
    byGroup[area] += items.filter((i) => i.checked).length;
  });

  return { overall, done, total, byGroup, counts };
}
window.EB_tasksProgress = EB_tasksProgress;

/**
 * EB_updateKPIs() — função central que "refresca" a interface
 * sempre que algo muda (cálculo, checkbox de tarefa, carregar
 * projeto etc.). Atualiza:
 *   - o KPI "Tarefas concluídas" e a barra de progresso geral;
 *   - a lista de progresso por área;
 *   - o resumo de tarefas da aba Relatório (via EB_renderReportTasks).
 */
window.EB_updateKPIs = function () {
  const data = EB_collect(true); // utils.js — já inclui tasksProgress
  const prog = data.tasksProgress;

  document.getElementById('kpiTasks').textContent = prog.overall + '%';
  document.getElementById('progressOverall').style.width = prog.overall + '%';

  const areaNames = {
    energia: EB_tr('Energia', 'Energy'),
    processo: EB_tr('Processo', 'Process'),
    manutencao: EB_tr('Manutenção', 'Maintenance'),
    gestao: EB_tr('Gestão', 'Management'),
  };
  const list = document.getElementById('progressList');
  list.innerHTML = '';
  Object.keys(areaNames).forEach((area) => {
    const done = prog.byGroup[area] || 0;
    const cnt = prog.counts[area] || 0;
    const perc = cnt ? Math.round((done / cnt) * 100) : 0;
    const li = document.createElement('li');
    li.innerHTML = `<span>${areaNames[area]}</span><strong>${perc}%</strong>`;
    list.appendChild(li);
  });

  EB_renderReportTasks();
  // Atualiza o "2/6" no cabeçalho de cada grupo de tarefas (tasks.js),
  // pra dar noção do progresso mesmo com o grupo fechado.
  if (window.EB_updateTaskGroupCounts) window.EB_updateTaskGroupCounts();
};

/**
 * EB_renderReportTasks() — preenche a lista de tarefas mostrada na
 * aba "Relatório", com um ícone indicando concluída (✅) ou
 * pendente (⬜) para cada uma.
 */
function EB_renderReportTasks() {
  const ul = document.getElementById('reportTasks');
  const tasks = [];
  document.querySelectorAll('#taskAccordion .task-item').forEach((it) => {
    const title = it.querySelector('label').innerText;
    const done = it.querySelector('input').checked;
    tasks.push({ title, done });
  });
  ul.innerHTML = tasks.map((t) => `<li>${t.done ? '✅' : '⬜'} ${t.title}</li>`).join('');
}
window.EB_renderReportTasks = EB_renderReportTasks;
