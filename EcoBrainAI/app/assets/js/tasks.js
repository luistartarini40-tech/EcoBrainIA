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
      const text = it.querySelector('label').innerText.toLowerCase(); // só o nome da tarefa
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

/* ============================================================
   RECOMENDAÇÕES — até 3 ações explicadas a partir dos dados
   ------------------------------------------------------------
   Usa as MESMAS regras que abrem os grupos no botão "Recomendar
   Tarefas" (main.js):
     - eletricidade > 40% do total → grupo Energia
     - há emissões de gás natural  → grupo Processo
     - há emissões de diesel       → grupo Manutenção
     - Gestão vale para qualquer perfil
   Para cada regra que se aplica, escolhemos tarefas do checklist
   que já existe, começando pela fonte com maior participação no
   total. Tarefas já concluídas são puladas (e continuam marcadas).
   O app NÃO estima economia: não há dados para isso.
   ============================================================ */

// Texto da explicação: recebe {pct, kg} da fonte e devolve { pt, en }
const RECO_RULES = [
  {
    key: 'gas', kg: 'gas_kg', applies: (r) => r.gas_kg > 0,
    tasks: [
      { id: 'task_processo_0', why: (d) => ({
        pt: `O gás natural responde por ${d.pct} das emissões estimadas (${d.kg} kg CO₂e). Na indústria, ele costuma ser queimado em fornos, estufas e caldeiras — por isso revisar os ciclos térmicos é um bom ponto de partida.`,
        en: `Natural gas accounts for ${d.pct} of estimated emissions (${d.kg} kg CO₂e). In industry it is usually burned in furnaces, ovens and boilers — so reviewing thermal cycles is a good place to start.` }) },
      { id: 'task_processo_1', why: (d) => ({
        pt: `O gás natural responde por ${d.pct} das emissões estimadas (${d.kg} kg CO₂e). Aproveitar o calor da exaustão de fornos e caldeiras é uma forma de atuar sobre essa fonte.`,
        en: `Natural gas accounts for ${d.pct} of estimated emissions (${d.kg} kg CO₂e). Recovering exhaust heat from furnaces and boilers is one way to act on this source.` }) },
    ],
  },
  {
    key: 'ele', kg: 'ele_kg', applies: (r) => r.ele_kg > r.total_kg * 0.4,
    tasks: [
      { id: 'task_energia_0', why: (d) => ({
        pt: `A eletricidade responde por ${d.pct} das emissões estimadas (${d.kg} kg CO₂e), mais de 40% do total. A iluminação é um uso de energia simples de revisar, por isso a troca por LED aparece primeiro.`,
        en: `Electricity accounts for ${d.pct} of estimated emissions (${d.kg} kg CO₂e), more than 40% of the total. Lighting is a simple energy use to review, so switching to LED comes first.` }) },
      { id: 'task_energia_3', why: (d) => ({
        pt: `A eletricidade responde por ${d.pct} das emissões estimadas (${d.kg} kg CO₂e). Desligar automaticamente equipamentos em stand-by atua diretamente sobre essa fonte.`,
        en: `Electricity accounts for ${d.pct} of estimated emissions (${d.kg} kg CO₂e). Automatically switching off equipment on standby acts directly on this source.` }) },
    ],
  },
  {
    key: 'diesel', kg: 'diesel_kg', applies: (r) => r.diesel_kg > 0,
    tasks: [
      { id: 'task_manutencao_0', why: (d) => ({
        pt: `O diesel responde por ${d.pct} das emissões estimadas (${d.kg} kg CO₂e). Ele costuma alimentar geradores, empilhadeiras e outros motores a combustão — acompanhar o estado desses equipamentos é um primeiro passo.`,
        en: `Diesel accounts for ${d.pct} of estimated emissions (${d.kg} kg CO₂e). It usually powers generators, forklifts and other combustion engines — monitoring the condition of this equipment is a first step.` }) },
      { id: 'task_manutencao_2', why: (d) => ({
        pt: `O diesel responde por ${d.pct} das emissões estimadas (${d.kg} kg CO₂e). Manter motores e bombas lubrificados e alinhados é uma ação ligada a essa fonte.`,
        en: `Diesel accounts for ${d.pct} of estimated emissions (${d.kg} kg CO₂e). Keeping motors and pumps lubricated and aligned is an action tied to this source.` }) },
    ],
  },
];
const RECO_GESTAO = {
  id: 'task_gestao_0', why: () => ({
    pt: 'Para confirmar onde o consumo acontece de fato, medir por setor ajuda a validar estas prioridades com dados da sua própria planta.',
    en: 'To confirm where consumption actually happens, metering by sector helps validate these priorities with data from your own plant.' }),
};

let lastReco = null; // { result, items } — refeito ao trocar o idioma

function isDone(taskId) {
  const c = document.getElementById(taskId);
  return !!(c && c.checked);
}

/** Escolhe até 3 tarefas pendentes, da fonte com maior participação para a menor. */
function pickRecommendations(r) {
  if (!(r.total_kg > 0)) return [];
  const rules = RECO_RULES.filter((rule) => rule.applies(r)).sort((a, b) => r[b.kg] - r[a.kg]);
  const picked = [];
  const queues = rules.map((rule) => rule.tasks.filter((t) => !isDone(t.id)).map((t) => ({ rule, task: t })));
  // 1ª rodada: a primeira tarefa de cada fonte; 2ª rodada: a segunda...
  for (let round = 0; round < 2 && picked.length < 3; round++) {
    queues.forEach((q) => { if (q[round] && picked.length < 3) picked.push(q[round]); });
  }
  if (picked.length < 3 && !isDone(RECO_GESTAO.id)) picked.push({ rule: null, task: RECO_GESTAO });
  return picked;
}

function groupOf(taskId) {
  return TASK_GROUPS.find((g) => taskId.startsWith(`task_${g.id}_`));
}

function renderRecommendations() {
  const panel = document.getElementById('recoPanel');
  if (!lastReco) { panel.hidden = true; return; }
  const { result: r, items } = lastReco;
  const sh = EB_shares(r);

  const intro = document.getElementById('recoIntro');
  if (!(r.total_kg > 0)) {
    intro.textContent = EB_tr(
      'O cálculo atual não tem emissões (consumo ou fatores iguais a zero), então não há uma fonte para priorizar. O grupo Gestão foi aberto como ponto de partida.',
      'The current calculation has no emissions (zero consumption or factors), so there is no source to prioritize. The Management group was opened as a starting point.');
  } else if (!items.length) {
    intro.textContent = EB_tr(
      'As ações sugeridas para o seu perfil de consumo já estão concluídas. Os grupos relevantes continuam abertos na lista abaixo.',
      'The actions suggested for your consumption profile are already completed. The relevant groups remain open in the list below.');
  } else {
    intro.textContent = EB_tr(
      `Com base no último cálculo (${EB_fmt(r.total_kg, 0, 2)} kg CO₂e). Elas indicam por onde começar — o app não estima economia, porque não há dados para isso.`,
      `Based on the latest calculation (${EB_fmt(r.total_kg, 0, 2)} kg CO₂e). They show where to start — the app does not estimate savings, as there is no data for that.`);
  }

  document.getElementById('recoList').innerHTML = items.map(({ rule, task }) => {
    const g = groupOf(task.id);
    const idx = Number(task.id.split('_').pop());
    const d = rule ? { pct: EB_fmt(sh[rule.key], 1) + '%', kg: EB_fmt(r[rule.kg], 0, 2) } : {};
    return `<li class="reco-item">
        <div class="reco-item-head">
          <strong>${pick(g.items[idx])}</strong>
          ${isDone(task.id) ? `<span class="reco-done">✓ ${EB_tr('Concluída', 'Done')}</span>` : ''}
          <span class="level-badge level-${g.level}">${pick(g.title)} · ${pick(LEVEL_LABELS[g.level])}</span>
        </div>
        <p>${pick(task.why(d))}</p>
        <button type="button" class="btn ghost btn-sm" data-goto="${task.id}">${EB_tr('Ver na lista', 'Show in list')}</button>
      </li>`;
  }).join('');
  panel.hidden = false;
}

/** Marca as tarefas sugeridas no checklist (selo "Sugerida"). */
function highlightSuggested(ids) {
  document.querySelectorAll('#taskAccordion .task-item').forEach((it) => {
    it.classList.remove('is-suggested');
    const badge = it.querySelector('.reco-badge');
    if (badge) badge.remove();
  });
  ids.forEach((id) => {
    const input = document.getElementById(id);
    if (!input) return;
    const item = input.closest('.task-item');
    item.classList.add('is-suggested');
    const badge = document.createElement('span');
    badge.className = 'reco-badge';
    badge.textContent = EB_tr('Sugerida', 'Suggested');
    item.appendChild(badge);
  });
}

/**
 * EB_showRecommendations(result) — chamada pelo botão "Recomendar
 * Tarefas" depois do cálculo validado. Limpa filtros antigos (que
 * poderiam esconder as sugestões), mostra o painel e destaca as
 * tarefas no checklist. Não altera nenhuma tarefa concluída.
 */
window.EB_showRecommendations = function (result) {
  const items = pickRecommendations(result);
  lastReco = { result, items };

  const search = document.getElementById('taskSearch');
  const area = document.getElementById('taskArea');
  const level = document.getElementById('taskLevel');
  const hadFilters = !!(search.value || area.value || level.value);
  search.value = ''; area.value = ''; level.value = '';
  applyTaskFilters();
  document.getElementById('recoFilterNote').hidden = !hadFilters;

  // Garante que o grupo de cada sugestão está aberto
  items.forEach(({ task }) => {
    const g = document.getElementById(task.id).closest('.group');
    g.classList.add('open');
    g.querySelector('.toggle').setAttribute('aria-expanded', 'true');
  });

  highlightSuggested(items.map(({ task }) => task.id));
  renderRecommendations();
};

/** Some com o painel e os destaques (novo cálculo, novo projeto...). */
window.EB_clearRecommendations = function () {
  lastReco = null;
  highlightSuggested([]);
  document.getElementById('recoPanel').hidden = true;
  document.getElementById('recoFilterNote').hidden = true;
};

/** Troca de idioma: refaz textos do painel e dos selos. */
window.EB_translateRecommendations = function () {
  if (!lastReco) return;
  highlightSuggested(lastReco.items.map(({ task }) => task.id));
  renderRecommendations();
};

// "Ver na lista": rola até a tarefa e coloca o foco no checkbox
document.getElementById('recoList').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-goto]');
  if (!btn) return;
  const input = document.getElementById(btn.dataset.goto);
  const item = input.closest('.task-item');
  item.scrollIntoView({ block: 'center', behavior: 'smooth' });
  input.focus({ preventScroll: true });
  item.classList.add('flash');
  setTimeout(() => item.classList.remove('flash'), 1600);
});
document.getElementById('recoClose').addEventListener('click', () => window.EB_clearRecommendations());
