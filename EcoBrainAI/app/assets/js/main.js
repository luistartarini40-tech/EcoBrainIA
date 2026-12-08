/* ============================================================
   MAIN.JS — Ponto de entrada: liga os eventos e inicializa o app
   ------------------------------------------------------------
   Este é o último script carregado (ver a ordem em app.html) —
   por isso ele pode usar com segurança tudo que os outros
   arquivos definiram (calc, renderTasks, EB_updateKPIs, etc.).
   ============================================================ */
(function () {

  // Botão "Recomendar Tarefas": em vez de gerar tarefas novas, ele
  // abre os grupos do acordeão mais relevantes para o perfil de
  // consumo informado — uma heurística simples, não uma IA de verdade
  // (isso é um candidato natural pra virar IA de verdade no futuro).
  document.getElementById('recomendar').addEventListener('click', () => {
    // Mesma validação do "Calcular": com algum campo inválido, mostra
    // os erros na aba Dados e não recomenda nada (antes, este botão
    // aceitava consumo negativo e mostrava emissões negativas).
    const run = EB_runCalculation({ context: 'recommend' }); // utils.js
    if (!run) return;
    const calc = run.result;

    const openGroup = (id) => {
      const g = document.querySelector(`.group[data-area="${id}"]`);
      if (!g) return;
      g.classList.add('open');
      // A seta (chevron) gira sozinha via CSS a partir da classe
      // "open" — só precisamos manter o aria-expanded correto pra
      // quem usa leitor de tela.
      const btn = g.querySelector('.toggle');
      if (btn) btn.setAttribute('aria-expanded', 'true');
    };

    // Regras da recomendação:
    // - eletricidade responde por mais de 40% do total → abre "Energia"
    // - há consumo de gás → abre "Processo" (fornos/estufas usam gás)
    // - há consumo de diesel → abre "Manutenção" (vazamentos, motores)
    // - "Gestão" é sempre aberta, pois vale para qualquer perfil
    if (calc.ele_kg > calc.total_kg * 0.4) openGroup('energia');
    if (calc.gas_kg > 0) openGroup('processo');
    if (calc.diesel_kg > 0) openGroup('manutencao');
    openGroup('gestao');

    EB_updateKPIs(); // kpis.js
    // Até 3 ações destacadas, com explicação ligada aos números
    // (tasks.js). Limpa filtros antigos que esconderiam as sugestões.
    EB_showRecommendations(calc);
    EB_showTab('tarefas'); // ui.js
    document.getElementById('recoPanel').focus();
  });

  // Botão "Calcular" (envio do formulário da aba Dados)
  document.getElementById('calcForm').addEventListener('submit', (e) => {
    e.preventDefault(); // não recarrega a página
    if (EB_runCalculation({ context: 'calc' })) {
      EB_clearRecommendations(); // sugestões antigas eram de outro cálculo (tasks.js)
      EB_updateKPIs(); // kpis.js
    }
  });

  // Qualquer mudança num campo do formulário: avisa que o resultado
  // na tela é do cálculo anterior e atualiza os erros (utils.js).
  document.getElementById('calcForm').addEventListener('input', (e) => {
    // o nome não muda o cálculo: só atualiza o cabeçalho do relatório
    if (e.target.id === 'projectName') return EB_renderReportHead();
    EB_markDirty();
    if (e.target.closest('.factor')) EB_updateFactorMeta(); // origem do fator, ao vivo
  });

  // Botão "Recalcular agora" do aviso de resultado desatualizado
  document.getElementById('staleCalc').addEventListener('click', () => {
    if (EB_runCalculation({ context: 'calc' })) {
      EB_clearRecommendations();
      EB_updateKPIs();
    }
  });

  // Qualquer checkbox de tarefa marcado/desmarcado também atualiza os KPIs
  // (além de salvar o estado, que já é feito em tasks.js/saveTasksState)
  document.addEventListener('change', (e) => {
    if (e.target.matches('#taskAccordion input[type="checkbox"]')) {
      EB_updateKPIs();
      EB_translateRecommendations(); // mostra "Concluída" nas sugestões marcadas
    }
  });

  // Troca de idioma (botão EN/PT — ver ../assets/js/i18n.js): os
  // textos fixos do HTML o i18n.js já troca sozinho; aqui refazemos
  // os que o próprio app gera via JavaScript.
  document.addEventListener('eb:langchange', () => {
    translateTasks(); // tasks.js — nomes das tarefas e dos grupos
    EB_renderResults(); // utils.js — números no formato do idioma + relatório
    EB_refreshErrors(); // utils.js — mensagens de erro visíveis no novo idioma
    EB_updateKPIs();  // kpis.js — progresso por área e resumo do plano
    applyTaskFilters(); // tasks.js — refaz a busca no novo idioma
    EB_translateRecommendations(); // tasks.js — painel de ações sugeridas
  });

  // ---- Inicialização, executada uma vez ao carregar a página ----
  renderTasks();   // tasks.js — monta o acordeão de tarefas
  EB_runCalculation({ focus: false }); // utils.js — calcula com os valores iniciais do formulário
  EB_updateKPIs(); // kpis.js — popula KPIs/progresso/relatório iniciais
})();
