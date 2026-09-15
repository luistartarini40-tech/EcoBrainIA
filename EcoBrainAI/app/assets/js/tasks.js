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

const TASK_GROUPS = [
  {
    id: 'energia', title: 'Energia', level: 'baixo', items: [
      'Trocar lâmpadas por LED industrial (IP65)',
      'Instalar sensores de presença em áreas de baixa ocupação',
      'Adequar fator de potência (bancos de capacitores)',
      'Implantar desligamento automático em stand-by',
      'Treinamento de uso racional de energia',
      'Meta mensal de redução por célula de produção',
    ],
  },
  {
    id: 'processo', title: 'Processo', level: 'medio', items: [
      'Otimização de ciclos térmicos (fornos/estufas)',
      'Recuperação de calor de exaustão',
      'Revisão de layout para reduzir transporte interno',
      'Padronização de set-ups para reduzir perdas',
      'Reaproveitamento de água de processo (onde aplicável)',
      'Controle estatístico de processo (CEP)',
    ],
  },
  {
    id: 'manutencao', title: 'Manutenção', level: 'baixo', items: [
      'Plano de manutenção preditiva (vibração/termografia)',
      'Vedação de vazamentos de ar comprimido',
      'Lubrificação e alinhamento de motores e bombas',
      'Limpeza de trocadores e filtros',
      'Calibração de sensores e medidores críticos',
      'Checklist semanal de anomalias energéticas',
    ],
  },
  {
    id: 'gestao', title: 'Gestão', level: 'alto', items: [
      'Instalar medidores setoriais (submetering)',
      'Implementar metas com bonificação por economia',
      'Contratar energia renovável (PPA/mercado livre)',
      'Projeto fotovoltaico on-site (viabilidade/ROI)',
      'Inventário de emissões anual e reporte ESG',
      'Política interna de compras sustentáveis',
    ],
  },
];

// Rótulo e classe CSS (cor) de cada nível de custo — usado no
// "selinho" (badge) ao lado do nome de cada grupo.
const LEVEL_LABELS = { baixo: 'Baixo custo', medio: 'Médio custo', alto: 'Alto custo' };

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
          ${g.title}
          <span class="level-badge level-${g.level}">${LEVEL_LABELS[g.level]}</span>
        </span>
        <span class="group-meta">
          <span class="group-count" data-count-for="${g.id}">0/${g.items.length}</span>
          <button type="button" class="toggle" aria-expanded="false" aria-label="Abrir grupo ${g.title}">
            <span class="chevron" aria-hidden="true">▾</span>
          </button>
        </span>
      </h3>
      <div class="content"></div>`;

    const content = div.querySelector('.content');
    g.items.forEach((title, idx) => {
      // id previsível (ex.: task_energia_0) usado para salvar/restaurar
      // o estado de cada checkbox entre sessões (ver EB_fill em utils.js)
      const id = `task_${g.id}_${idx}`;
      const item = document.createElement('div');
      item.className = 'task-item';
      item.innerHTML = `<input type="checkbox" id="${id}" />
          <label for="${id}">${title}</label>`;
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
 * saveTasksState() — grava o estado atual (todos os campos +
 * checkboxes) no localStorage, sob o nome do projeto atual.
 * Só salva se já existir um nome de projeto preenchido, para não
 * criar entradas "sem nome" no banco local.
 */
function saveTasksState() {
  const data = EB_collect(); // utils.js
  const store = JSON.parse(localStorage.getItem('eb_store') || '{}');
  if (data.projectName) {
    store[data.projectName] = data;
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
