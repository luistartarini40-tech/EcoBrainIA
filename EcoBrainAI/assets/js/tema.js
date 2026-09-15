/* ============================================================
   TEMA.JS — Tema claro/escuro, tamanho de fonte e ano do rodapé
   ------------------------------------------------------------
   Roda em todas as páginas do site institucional (index, sobre,
   servicos, contato). O app (app/app.html) usa a MESMA chave de
   localStorage ("eb_theme") para que o tema escolhido no site
   continue valendo quando a pessoa entra no app — antes cada um
   usava uma chave diferente ("theme" aqui vs "eb_theme" no app)
   e o tema "esquecia" ao trocar de página. Foi corrigido.
   ============================================================ */
(function () {

  // ---- PARTE 1: TEMA CLARO/ESCURO ----------------------------

  const root = document.documentElement; // a tag <html>
  const savedTheme = localStorage.getItem('eb_theme');
  if (savedTheme === 'dark') {
    root.classList.add('dark');
  }

  // Preenche o ano no rodapé (© <span id="year"></span>)
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  const themeBtn = document.getElementById('themeToggle');
  if (themeBtn) {
    // aria-pressed avisa leitores de tela se o botão está "ativado"
    const syncButtonState = () => {
      const isDark = root.classList.contains('dark');
      themeBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      themeBtn.textContent = isDark ? '☀️' : '🌙';
    };
    syncButtonState();

    themeBtn.addEventListener('click', () => {
      root.classList.toggle('dark');
      localStorage.setItem('eb_theme', root.classList.contains('dark') ? 'dark' : 'light');
      syncButtonState();
    });
  }

  // ---- PARTE 2: TAMANHO DE FONTE (botões A- / A+) -------------
  // A "escala" é um multiplicador sobre 16px (tamanho padrão do
  // navegador). Ex.: escala 1.25 = 20px. Fica salva no navegador
  // da pessoa para valer nas próximas visitas.

  const getScale = () => parseFloat(localStorage.getItem('eb_fontScale') || '1');

  const applyScale = () => {
    document.body.style.fontSize = (16 * getScale()) + 'px';
  };

  const saveScale = (value) => {
    localStorage.setItem('eb_fontScale', String(value));
    applyScale();
  };

  applyScale(); // aplica assim que a página carrega

  const incBtn = document.getElementById('fontInc');
  const decBtn = document.getElementById('fontDec');

  // Limites de zoom de fonte: em telas médias (801-837px) o limite
  // máximo é menor para não quebrar o layout do menu nesse intervalo.
  const desktopLimits = { min: 0.8125, max: 1.25 };   // 13px – 20px
  const mediumLimits = { min: 0.8125, max: 0.875 };   // 13px – 14px
  const mediumScreenQuery = window.matchMedia('(min-width: 801px) and (max-width: 837px)');
  const currentLimits = () => (mediumScreenQuery.matches ? mediumLimits : desktopLimits);

  const STEP = 0.0625; // equivale a ~1px (1 / 16)

  if (incBtn) {
    incBtn.addEventListener('click', () => {
      const limits = currentLimits();
      saveScale(Math.min(limits.max, getScale() + STEP));
    });
  }
  if (decBtn) {
    decBtn.addEventListener('click', () => {
      const limits = currentLimits();
      saveScale(Math.max(limits.min, getScale() - STEP));
    });
  }

})();
