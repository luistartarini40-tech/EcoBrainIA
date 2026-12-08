/* ============================================================
   TASKS.JS — Checklist de tarefas de redução (acordeão + filtro)
   ------------------------------------------------------------
   TASK_GROUPS é a "base de conhecimento" das recomendações: uma
   lista fixa de ações por área (energia, processo, manutenção,
   gestão), cada uma com um nível de custo (baixo/médio/alto).

   Hoje essas tarefas são as MESMAS para qualquer empresa — o app
   não personaliza a lista com base no cálculo de emissões, só
   ABRE os grupos mais relevantes (isso é feito em main.js, no
   clique do botão "Recomendar Tarefas"). Numa versão futura (com
   IA), essa lista pode passar a ser gerada/priorizada de verdade
   a partir dos dados de cada empresa.
   ============================================================ */

// Cada texto tem a versão em português (pt) e em inglês (en) — o
// app mostra a do idioma escolhido (ver i18n.js). Para adicionar uma
// tarefa nova, acrescente um item { pt: '...', en: '...' } no grupo.
const TASK_GROUPS = [
  {
    id: 'energia', title: { pt: 'Energia', en: 'Energy' }, level: 'baixo', items: [
      { pt: 'Trocar lâmpadas por LED industrial (IP65)', en: 'Replace lamps with industrial LED fixtures (IP65)' },
      { pt: 'Instalar sensores de presença em áreas de baixa ocupação', en: 'Install occupancy sensors in low-traffic areas' },
      { pt: 'Adequar fator de potência (bancos de capacitores)', en: 'Correct the power factor (capacitor banks)' },
      { pt: 'Implantar desligamento automático em stand-by', en: 'Set up automatic shutdown for equipment on standby' },
      { pt: 'Treinamento de uso racional de energia', en: 'Training on efficient energy use' },
      { pt: 'Meta mensal de redução por célula de produção', en: 'Monthly reduction target for each production cell' },
    ],
  },
  {
    id: 'processo', title: { pt: 'Processo', en: 'Process' }, level: 'medio', items: [
      { pt: 'Otimização de ciclos térmicos (fornos/estufas)', en: 'Optimize thermal cycles (furnaces/ovens)' },
      { pt: 'Recuperação de calor de exaustão', en: 'Recover heat from exhaust' },
      { pt: 'Revisão de layout para reduzir transporte interno', en: 'Review the plant layout to reduce internal transport' },
      { pt: 'Padronização de set-ups para reduzir perdas', en: 'Standardize setups to reduce losses' },
      { pt: 'Reaproveitamento de água de processo (onde aplicável)', en: 'Reuse process water (where applicable)' },
      { pt: 'Controle estatístico de processo (CEP)', en: 'Statistical process control (SPC)' },
    ],
  },
  {
    id: 'manutencao', title: { pt: 'Manutenção', en: 'Maintenance' }, level: 'baixo', items: [
      { pt: 'Plano de manutenção preditiva (vibração/termografia)', en: 'Predictive maintenance plan (vibration/thermography)' },
      { pt: 'Vedação de vazamentos de ar comprimido', en: 'Seal compressed air leaks' },
      { pt: 'Lubrificação e alinhamento de motores e bombas', en: 'Lubricate and align motors and pumps' },
      { pt: 'Limpeza de trocadores e filtros', en: 'Clean heat exchangers and filters' },
      { pt: 'Calibração de sensores e medidores críticos', en: 'Calibrate critical sensors and meters' },
      { pt: 'Checklist semanal de anomalias energéticas', en: 'Weekly checklist of energy anomalies' },
    ],
  },
  {
    id: 'gestao', title: { pt: 'Gestão', en: 'Management' }, level: 'alto', items: [
      { pt: 'Instalar medidores setoriais (submetering)', en: 'Install meters by sector (submetering)' },
      { pt: 'Implementar metas com bonificação por economia', en: 'Set targets with bonuses for savings' },
      { pt: 'Contratar energia renovável (PPA/mercado livre)', en: 'Buy renewable energy (PPA/free energy market)' },
      { pt: 'Projeto fotovoltaico on-site (viabilidade/ROI)', en: 'On-site solar PV project (feasibility/ROI)' },
      { pt: 'Inventário de emissões anual e reporte ESG', en: 'Annual emissions inventory and ESG reporting' },
      { pt: 'Política interna de compras sustentáveis', en: 'Internal sustainable purchasing policy' },
    ],
  },
];

// Atalho: escolhe o texto { pt, en } no idioma atual (EB_lang vem de i18n.js)
const pick = (text) => text[EB_lang()] || text.pt;

// Rótulo e classe CSS (cor) de cada nível de custo — usado no
// "selinho" (badge) ao lado do nome de cada grupo.
const LEVEL_LABELS = {
  baixo: { pt: 'Baixo custo', en: 'Low cost' },
  medio: { pt: 'Médio custo', en: 'Medium cost' },
  alto: { pt: 'Alto custo', en: 'High cost' },
};

/**
 * renderTasks() — monta o HTML do acordeão (um grupo por área,
 * com as tarefas daquela área dentro) a partir de TASK_GROUPS, e
 * liga os eventos de abrir/fechar grupo e de marcar/desmarcar
 * checkbox. Chamada uma única vez, na inicialização (main.js).
 */
function renderTasks() {
  const acc = document.getElementById('taskAccordion');
  acc.innerHTML = '';

  TASK_GROUPS.forEach((g) => {
    const div = document.createElement('div');
    div.className = 'group';
    div.dataset.area = g.id;
    div.dataset.level = g.level;
    div.innerHTML = `
      <h3>
        <span class="group-title">
          <span class="group-name">${pick(g.title)}</span>
          <span class="level-badge level-${g.level}">${pick(LEVEL_LABELS[g.level])}</span>
        </span>
        <span class="group-meta">
          <span class="group-count" data-count-for="${g.id}">0/${g.items.length}</span>
          <button type="button" class="toggle" aria-expanded="false" aria-label="${EB_tr('Abrir grupo', 'Open group')} ${pick(g.title)}">
            <span class="chevron" aria-hidden="true">▾</span>
          </button>
        </span>
      </h3>
      <div class="content"></div>`;

    const content = div.querySelector('.content');
    g.items.forEach((text, idx) => {
      // id previsível (ex.: task_energia_0) usado para salvar/restaurar
      // o estado de cada checkbox entre sessões (ver EB_fill em utils.js)
      const id = `task_${g.id}_${idx}`;
      const item = document.createElement('div');
      item.className = 'task-item';
      item.innerHTML = `<input type="checkbox" id="${id}" />
          <label for="${id}">${pick(text)}</label>`;
      content.appendChild(item);
    });
    acc.appendChild(div);
  });

  // Abrir/fechar cada grupo ao clicar no botão de seta
  acc.querySelectorAll('.toggle').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const g = e.target.closest('.group');
      const isOpen = g.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(isOpen));
    });
  });

  // Sempre que uma tarefa é marcada/desmarcada, salva o estado
  // imediatamente (se já houver um projeto com nome preenchido).
  acc.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
    chk.addEventListener('change', saveTasksState);
  });

  updateGroupCounts();
}

/**
 * updateGroupCounts() — atualiza o texto "X/Y" no cabeçalho de cada
 * grupo (ex.: "2/6"), para dar uma ideia do progresso SEM precisar
 * abrir o grupo. Chamada sempre que algo muda (ver EB_updateKPIs
 * em kpis.js, que é o "ponto central" de atualização da tela).
 */
function updateGroupCounts() {
  document.querySelectorAll('#taskAccordion .group').forEach((g) => {
    const checkboxes = g.querySelectorAll('.task-item input');
    const done = Array.from(checkboxes).filter((c) => c.checked).length;
    const countEl = g.querySelector('.group-count');
    if (countEl) countEl.textContent = `${done}/${checkboxes.length}`;
  });
}
window.EB_updateTaskGroupCounts = updateGroupCounts;

/**
 * translateTasks() — troca o texto das tarefas para o idioma atual
 * SEM remontar o acordeão (assim as tarefas marcadas e os grupos
 * abertos continuam como estavam). Chamada por main.js quando o
 * idioma muda (evento "eb:langchange" disparado por i18n.js).
 */
function translateTasks() {
  TASK_GROUPS.forEach((g) => {
    const groupEl = document.querySelector(`#taskAccordion .group[data-area="${g.id}"]`);
    if (!groupEl) return;
    groupEl.querySelector('.group-name').textContent = pick(g.title);
    groupEl.querySelector('.level-badge').textContent = pick(LEVEL_LABELS[g.level]);
    groupEl.querySelector('.toggle').setAttribute('aria-label', `${EB_tr('Abrir grupo', 'Open group')} ${pick(g.title)}`);
    g.items.forEach((text, idx) => {
      const label = groupEl.querySelector(`label[for="task_${g.id}_${idx}"]`);
      if (label) label.textContent = pick(text);
    });
  });
}

/**
 * saveTasksState() — grava as tarefas marcadas no projeto salvo
 * com o nome atual (localStorage).
 */
function saveTasksState() {
  // Só atualiza as TAREFAS de um projeto que já foi salvo pelo botão
  // "Salvar" (que valida os dados). Antes, marcar uma tarefa gravava
  // também os campos do formulário sem validação — dava para salvar
  // um projeto com consumo negativo sem perceber.
  const data = EB_collect(); // utils.js
  const store = JSON.parse(localStorage.getItem('eb_store') || '{}');
  if (data.projectName && store[data.projectName]) {
    store[data.projectName].tasks = data.tasks;
    store[data.projectName].tasksProgress = data.tasksProgress;
    localStorage.setItem('eb_store', JSON.stringify(store));
  }
  EB_updateKPIs(); // kpis.js — atualiza indicadores E os contadores dos grupos
}

// Filtro de tarefas
/**
 * applyTaskFilters() — filtra o acordeão pela busca de texto e
 * pelos seletores de área/nível. Esconde (display:none) os itens
 * que não combinam, esconde o grupo inteiro se nenhum item dele
 * ficou visível, e mostra um aviso quando o filtro não encontra
 * absolutamente nada (em vez de a lista simplesmente "sumir").
 */
function applyTaskFilters() {
  const q = document.getElementById('taskSearch').value.toLowerCase();
  const area = document.getElementById('taskArea').value;
  const level = document.getElementById('taskLevel').value;
  let anyVisibleTotal = false;

  document.querySelectorAll('#taskAccordion .group').forEach((g) => {
    const matchArea = !area || g.dataset.area === area;
    const matchLevel = !level || g.dataset.level === level;
    let anyVisible = false;

    g.querySelectorAll('.task-item').forEach((it) => {
      const text = it.innerText.toLowerCase();
      const visible = matchArea && matchLevel && (!q || text.includes(q));
      it.style.display = visible ? '' : 'none';
      if (visible) anyVisible = true;
    });

    g.style.display = anyVisible ? '' : 'none';
    if (anyVisible) anyVisibleTotal = true;
  });

  document.getElementById('taskEmptyState').hidden = anyVisibleTotal;
}

document.getElementById('taskSearch').addEventListener('input', applyTaskFilters);
document.getElementById('taskArea').addEventListener('change', applyTaskFilters);
document.getElementById('taskLevel').addEventListener('change', applyTaskFilters);

document.getElementById('clearDone').addEventListener('click', () => {
  document.querySelectorAll('#taskAccordion input[type="checkbox"]').forEach((c) => (c.checked = false));
  saveTasksState();
  applyTaskFilters();
});
