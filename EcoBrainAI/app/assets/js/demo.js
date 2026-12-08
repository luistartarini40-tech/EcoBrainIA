/* ============================================================
   DEMO.JS — Exemplo de demonstração × dados da própria empresa
   ------------------------------------------------------------
   O app abre com um EXEMPLO fictício já preenchido (os valores
   estão no próprio app.html), para quem visita ver na hora como a
   calculadora funciona. Para ninguém achar que os 28,61 t CO₂e são
   "dados reais", um aviso "Dados de demonstração" fica no topo
   enquanto o exemplo estiver na tela.

   ORIGEM DOS DADOS — cada cálculo guarda de onde vieram os números:
     'demo'        → "Dados de demonstração": exatamente o exemplo
     'edited-demo' → "Exemplo editado": partiu do exemplo, mas algum
                     valor (consumo, produção ou fator) foi alterado
     'user'        → "Informados pelo usuário": começou em branco
                     ("Começar com meus dados" ou "Novo")
     'unknown'     → "Origem não registrada": projeto salvo por uma
                     versão antiga do app, que não guardava a origem

   Enquanto a "base" for o exemplo, a origem é decidida comparando o
   formulário com os valores do exemplo — assim, mudar só a produção
   vira "Exemplo editado" (o resto ainda é fictício), e salvar e
   reabrir o exemplo sem mudanças continua "Dados de demonstração".
   O nome do projeto e o mês de referência não contam: dar nome ao
   exemplo não transforma os números em dados reais.

   Funções globais:
     EB_startFresh()       → limpa o exemplo e abre o formulário vazio
     EB_loadDemo()         → volta a carregar o exemplo
     EB_currentOrigin()    → origem dos valores que estão no formulário
     EB_setOriginBase(b)   → 'demo' | 'user' | 'unknown'
   ============================================================ */
(function () {
  const $ = (id) => document.getElementById(id);

  // Valores do exemplo (os mesmos do app.html)
  const DEMO = { production: 10000, electricity: 50000, gas: 10000, diesel: 2000 };
  const DEFAULT_FACTORS = { fe_electricity: 0.085, fe_gas: 1.9, fe_diesel: 2.68 };
  const FACTOR_IDS = Object.keys(DEFAULT_FACTORS);

  EB_state.originBase = 'demo'; // a página abre com o exemplo

  // O formulário ainda tem EXATAMENTE os valores do exemplo?
  function matchesDemo() {
    const same = (id, v) => $(id).value.trim() !== '' && Number($(id).value) === v;
    return Object.entries(DEMO).every(([id, v]) => same(id, v)) &&
      FACTOR_IDS.every((id) => same(id, DEFAULT_FACTORS[id]) &&
        !$('src_' + id).value.trim() && !$('year_' + id).value.trim() && !$('region_' + id).value.trim());
  }

  window.EB_currentOrigin = function () {
    const base = EB_state.originBase;
    if (base === 'demo') return matchesDemo() ? 'demo' : 'edited-demo';
    return base === 'user' ? 'user' : 'unknown';
  };

  function syncNotices() {
    const origin = EB_currentOrigin();
    const isDemo = origin === 'demo' || origin === 'edited-demo';
    $('demoBanner').hidden = !isDemo;
    $('demoText').hidden = origin !== 'demo';
    $('editedText').hidden = origin !== 'edited-demo';
    if (window.EB_renderReportHead) EB_renderReportHead(); // "Origem dos dados" no relatório
    // Estado vazio: sem cálculo na tela (e sem exemplo)
    $('emptyNotice').hidden = !!EB_state.result || EB_state.originBase === 'demo';
  }
  window.EB_syncNotices = syncNotices;

  window.EB_setOriginBase = function (base) {
    EB_state.originBase = base;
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
    EB_setOriginBase('user');   // dados próprios a partir daqui
    EB_resetResults();          // utils.js — resultados viram "—"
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
    EB_setOriginBase('demo');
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

  // Qualquer mudança no formulário pode transformar o exemplo em
  // "Exemplo editado" (ou de volta, se o valor original for digitado)
  $('calcForm').addEventListener('input', syncNotices);

  syncNotices();
})();
