/* ============================================================
   UI.JS — Troca de abas (tabs) e tema claro/escuro do app
   ------------------------------------------------------------
   Usa a mesma chave de localStorage ("eb_theme") que o site
   institucional (assets/js/tema.js), então o tema escolhido em
   qualquer uma das duas partes vale para a outra também.
   ============================================================ */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // ---- Abas (Dashboard / Dados / Tarefas / Relatório) ----------
  // Cada botão .tab-btn tem um atributo data-tab que corresponde
  // ao id da seção "#tab-<nome>". showTab(nome) marca o botão certo
  // como ativo e mostra só a seção correspondente.
  //
  // Exposta como window.EB_showTab porque outros arquivos também
  // precisam trocar de aba por código — por exemplo, o botão "Novo"
  // (storage.js) leva direto para a aba "Dados" depois de limpar o
  // formulário, em vez de deixar a pessoa na aba em que já estava.
  function showTab(name) {
    $$('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    $$('.tab').forEach((t) => t.classList.toggle('active', t.id === 'tab-' + name));
  }
  window.EB_showTab = showTab;

  $$('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => showTab(btn.dataset.tab));
  });

  // ---- Menu de abas em telas pequenas (botão "☰") ----------------
  // Em telas largas o menu de abas (#appSidebar) fica sempre visível
  // na lateral; em telas pequenas (ver app-shell.css) ele some e
  // esse botão passa a abrir/fechar ele como um painel flutuante.
  const tabMenuToggle = $('#tabMenuToggle');
  const appSidebar = $('#appSidebar');
  if (tabMenuToggle && appSidebar) {
    const closeTabMenu = () => {
      appSidebar.classList.remove('open');
      tabMenuToggle.setAttribute('aria-expanded', 'false');
    };
    const openTabMenu = () => {
      // Posiciona o painel logo abaixo do cabeçalho. É calculado
      // aqui (em vez de um valor fixo no CSS) porque a altura do
      // cabeçalho muda conforme ele quebra linha em telas estreitas.
      const header = $('.site-header');
      appSidebar.style.top = header.getBoundingClientRect().bottom + 8 + 'px';
      appSidebar.classList.add('open');
      tabMenuToggle.setAttribute('aria-expanded', 'true');
    };
    tabMenuToggle.addEventListener('click', () => {
      appSidebar.classList.contains('open') ? closeTabMenu() : openTabMenu();
    });
    // Fecha ao escolher uma aba (faz mais sentido que continuar
    // tampando a tela) ou ao clicar fora do painel.
    appSidebar.addEventListener('click', (e) => {
      if (e.target.closest('.tab-btn')) closeTabMenu();
    });
    document.addEventListener('click', (e) => {
      if (!appSidebar.classList.contains('open')) return;
      if (appSidebar.contains(e.target) || e.target === tabMenuToggle) return;
      closeTabMenu();
    });
  }

  // ---- Tema claro/escuro ----------------------------------------
  const root = document.documentElement;
  const themeBtn = $('#themeToggle');
  const savedTheme = localStorage.getItem('eb_theme');
  if (savedTheme === 'dark') root.classList.add('dark');

  const syncButtonState = () => {
    if (!themeBtn) return;
    const isDark = root.classList.contains('dark');
    themeBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    themeBtn.textContent = isDark ? '☀️' : '🌙';
  };
  syncButtonState();

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      root.classList.toggle('dark');
      localStorage.setItem('eb_theme', root.classList.contains('dark') ? 'dark' : 'light');
      syncButtonState();
    });
  }
})();
