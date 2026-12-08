/* ============================================================
   DEMO.JS — Exemplo de demonstração × dados da própria empresa
   ------------------------------------------------------------
   O app abre com um EXEMPLO fictício já preenchido (os valores
   estão no próprio app.html), para quem visita ver na hora como a
   calculadora funciona. Para ninguém achar que os 28,61 t CO₂e são
   "dados reais", um aviso "Dados de demonstração" fica no topo
   enquanto o exemplo estiver na tela.

   O aviso some quando a pessoa:
     - clica em "Começar com meus dados" (ou em "Novo");
     - abre um projeto salvo;
     - altera a produção ou algum consumo.

   Funções globais:
     EB_startFresh()  → limpa o exemplo e abre o formulário vazio
     EB_loadDemo()    → volta a carregar o exemplo
     EB_setDemo(bool) → liga/desliga o aviso
   ============================================================ */
(function () {
  const $ = (id) => document.getElementById(id);

  // Valores do exemplo (os mesmos do app.html)
  const DEMO = { production: 10000, electricity: 50000, gas: 10000, diesel: 2000 };
  const DEFAULT_FACTORS = { fe_electricity: 0.085, fe_gas: 1.9, fe_diesel: 2.68 };
  const FACTOR_IDS = Object.keys(DEFAULT_FACTORS);

  EB_state.isDemo = true; // a página abre com o exemplo

  function syncNotices() {
    $('demoBanner').hidden = !EB_state.isDemo;
    if (window.EB_renderReportHead) EB_renderReportHead(); // "Origem dos dados" no relatório
    // Estado vazio: sem cálculo na tela (e sem exemplo)
    $('emptyNotice').hidden = !!EB_state.result || EB_state.isDemo;
  }
  window.EB_syncNotices = syncNotices;

  window.EB_setDemo = function (on) {
    EB_state.isDemo = !!on;
    syncNotices();
  };

  // Fatores voltam ao padrão ilustrativo (sem fonte/ano/região)
  function resetFactors() {
    FACTOR_IDS.forEach((id) => {
      $(id).value = DEFAULT_FACTORS[id];
      $('src_' + id).value = '';
      $('year_' + id).value = '';
      $('region_' + id).value = '';
    });
  }

  function uncheckTasks() {
    document.querySelectorAll('#taskAccordion input[type="checkbox"]').forEach((c) => (c.checked = false));
  }

  /**
   * EB_startFresh() — "Começar com meus dados" / "Novo": apaga o
   * consumo, a produção, o nome e o checklist do exemplo, deixa os
   * fatores no padrão (marcados como ilustrativos) e leva a pessoa
   * ao formulário. Nenhum resultado fica na tela até ela calcular.
   */
  window.EB_startFresh = function () {
    $('projectName').value = '';
    ['production', 'electricity', 'gas', 'diesel'].forEach((id) => ($(id).value = ''));
    if ($('referenceMonth')) $('referenceMonth').value = '';
    resetFactors();
    uncheckTasks();
    if (window.EB_clearRecommendations) EB_clearRecommendations(); // tasks.js
    EB_showErrors([], { focus: false });
    EB_resetResults();          // utils.js — resultados viram "—"
    EB_setDemo(false);
    EB_updateKPIs();
    EB_showTab('dados');
    $('projectName').focus();
  };
  // Compatibilidade: quem chamava EB_clear() agora começa do zero
  window.EB_clear = window.EB_startFresh;

  /** EB_loadDemo() — carrega de novo o exemplo de demonstração. */
  window.EB_loadDemo = function () {
    $('projectName').value = '';
    Object.entries(DEMO).forEach(([id, v]) => ($(id).value = v));
    if ($('referenceMonth')) $('referenceMonth').value = '';
    resetFactors();
    uncheckTasks();
    if (window.EB_clearRecommendations) EB_clearRecommendations();
    EB_setDemo(true);
    EB_runCalculation({ focus: false });
    EB_updateKPIs();
    EB_showTab('dashboard');
  };

  $('startOwn').addEventListener('click', EB_startFresh);
  $('loadDemo').addEventListener('click', EB_loadDemo);
  $('goData').addEventListener('click', () => {
    EB_showTab('dados');
    $('electricity').focus();
  });

  // Mexeu na produção ou no consumo → deixou de ser o exemplo
  $('calcForm').addEventListener('input', (e) => {
    if (EB_state.isDemo && ['production', 'electricity', 'gas', 'diesel'].includes(e.target.id)) EB_setDemo(false);
  });

  syncNotices();
})();
