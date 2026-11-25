/* ============================================================
   I18N.JS — Troca de idioma do site e do app (Português / Inglês)
   ------------------------------------------------------------
   Como funciona:

   1) No HTML, cada texto traduzível ganha um atributo com uma
      "chave", por exemplo:
        <a href="sobre.html" data-i18n="nav.about">Sobre Nós</a>
      O texto em PORTUGUÊS continua escrito no próprio HTML (como
      antes). Este arquivo só guarda as versões em INGLÊS, no
      dicionário EN logo abaixo.

   2) Atributos (placeholder, aria-label, title, alt, content)
      usam data-i18n-attr, no formato "atributo:chave", separados
      por vírgula quando há mais de um:
        <input data-i18n-attr="placeholder:contact.ph.name" ...>

   3) Textos criados pelo JavaScript (alertas, tabela do relatório,
      lista de tarefas...) usam a função EB_tr('português', 'inglês'),
      que devolve o texto no idioma atual.

   O idioma escolhido fica salvo no navegador (localStorage, chave
   "eb_lang") e vale para o site E para o app. Ao trocar, este
   arquivo dispara o evento "eb:langchange", que os outros scripts
   escutam para refazer os textos que eles mesmos geram.

   PARA ADICIONAR UM TEXTO NOVO: coloque data-i18n="minha.chave"
   no elemento do HTML e acrescente 'minha.chave': 'English text'
   no dicionário EN. Se esquecer a tradução, o texto em português
   continua aparecendo (nada quebra).

   IMPORTANTE: este arquivo precisa ser carregado ANTES dos outros
   scripts da página (eles usam EB_tr).
   ============================================================ */
(function () {

  // ---- Dicionário em inglês ------------------------------------
  // As traduções podem conter HTML simples (<strong>, <br>), porque
  // são aplicadas com innerHTML.
  const EN = {
    // --- Cabeçalho (todas as páginas do site) ---
    'skip': 'Skip to content',
    'brand.home': 'Home page',
    'nav.label': 'Primary navigation',
    'nav.home': 'Home',
    'nav.about': 'About Us',
    'nav.services': 'Services',
    'nav.contact': 'Contact',
    'nav.app': 'Open the App',
    'theme.toggle': 'Toggle theme',
    'font.controls': 'Font size controls',
    'font.dec': 'Decrease font size',
    'font.inc': 'Increase font size',

    // --- Rodapé (todas as páginas do site) ---
    'footer.tagline': 'Startup Explorer — Academic project',
    'footer.rights': 'All rights reserved.',
    'footer.lgpd': '<strong>LGPD (Brazilian data protection law) &amp; Ethics</strong><br>\n          This site is a demo and does not store sensitive data. In a production environment, add a Privacy Policy, Terms of Use and a Cookie Notice.',
    'footer.a11y': '<strong>Accessibility</strong><br>\n          Adjust the font size (A-/A+), turn on dark mode, switch the language (EN/PT) and navigate with the keyboard (Tab/Shift+Tab).',

    // --- Início (index.html) ---
    'home.title': 'EcoBrain.AI — Smart sustainability for industry',
    'home.meta': 'EcoBrain.AI: a platform that calculates factories’ carbon footprint, recommends reduction actions and tracks results.',
    'home.tag': 'Academic Project — Startup Explorer',
    'home.h1': 'Smart sustainability for industry',
    'home.lead': 'EcoBrain.AI turns consumption data into practical recommendations: calculate your factory’s carbon footprint, get an action plan and track your progress with <strong>reliable reports</strong>.',
    'home.btn.services': 'Explore our services',
    'home.btn.about': 'About the project',
    'home.mock.kpi1': '4.8 t',
    'home.mock.kpi1.label': 'CO₂e / month',
    'home.mock.kpi2': '0.48',
    'home.mock.kpi2.label': 'kg / unit',
    'home.mock.kpi3.label': 'Plan completed',
    'home.problem': 'The Problem',
    'home.problem1.h': 'Industrial emissions',
    'home.problem1.p': 'Industry accounts for a significant share of CO₂ emissions. Monitoring lacks continuity and standardization.',
    'home.problem2.h': 'ESG pressure',
    'home.problem2.p': 'Customers, investors and governments demand proof of results backed by verifiable data.',
    'home.problem3.h': 'Expensive solutions',
    'home.problem3.p': 'Consulting is one-off and costly. What’s missing is a continuous digital tool.',
    'home.solution': 'Our Solution',
    'home.solution1.h': 'Automatic calculation',
    'home.solution1.p': 'Enter data on machines, energy and production. The system estimates the footprint by source/process.',
    'home.solution2.h': 'Personalized tasks',
    'home.solution2.p': 'An action plan with estimated impact (tCO₂e), deadlines and owners.',
    'home.solution3.h': 'Reliable reports',
    'home.solution3.p': 'Indicators and history with CSV export for assessments.',
    'home.impact': 'Expected Impact',
    'home.impact1.v': '−15% to −30%',
    'home.impact1.l': 'CO₂ in 12–24 months*',
    'home.impact2.v': '−10% to −20%',
    'home.impact2.l': 'Energy savings*',
    'home.impact3.l': 'Reliable reports',
    'home.impact4.v': '6–12 months',
    'home.impact4.l': 'Estimated payback*',
    'home.impact.note': '*Indicative estimates; replace with pilot/regulatory data when available.',

    // --- Sobre Nós (sobre.html) ---
    'about.title': 'EcoBrain.AI — About Us',
    'about.meta': 'History, mission, vision and values of the EcoBrain.AI project. Team members and their roles.',
    'about.lead': 'We combine technology and sustainability to decarbonize industry in an accessible, continuous way.',
    'about.history': 'History',
    'about.history.p': 'EcoBrain.AI was born as a <strong>Startup Explorer</strong> project, with the goal of turning one-off assessments into a digital, ever-improving emissions-reduction process. Our focus is to make carbon monitoring and management tools accessible to small and medium-sized industries.',
    'about.mission': 'Mission',
    'about.mission.p': 'To enable industries of all sizes to measure and reduce their emissions with simple data and practical plans.',
    'about.vision': 'Vision',
    'about.vision.p': 'To become a reference in supporting industrial decarbonization in Brazil and Latin America.',
    'about.values': 'Values',
    'about.values1': 'Transparency and accountability',
    'about.values2': 'Innovation focused on impact',
    'about.values3': 'Accessibility and inclusion',
    'about.rules': 'Meeting the competition rules',
    'about.rules.p': 'Multi-page structure, external CSS and JS, responsive design, accessibility, a working form and README documentation — as required by Startup Explorer.',
    'about.team': 'Team',
    'about.founder': 'Founder',
    'about.photo.bruno': 'Photo of Bruno Montagnoli',
    'about.photo.rapha': 'Photo of Raphaela Mello',
    'about.photo.luis': 'Photo of Luís Tartarini',
    'about.photo.enzo': 'Photo of Enzo Silva',

    // --- Serviços (servicos.html) ---
    'services.title': 'EcoBrain.AI — Services',
    'services.meta': 'Services and products: footprint calculation, an action plan with tasks, and reliable reports.',
    'services.h1': 'Services &amp; Products',
    'services.lead': 'From assessment to results: tools to measure, reduce and communicate your decarbonization journey.',
    'services.cta': 'Open the App now',
    'services.portfolio': 'Portfolio',
    'services.calc.h': 'Footprint Calculation',
    'services.calc.p': 'Register machines, energy mix and production. Emissions are estimated by scope and process.',
    'services.calc.btn': 'Use it now',
    'services.tasks.h': 'Task Plan',
    'services.tasks.p': 'Step-by-step tasks with estimated impact (tCO₂e), owners and deadlines.',
    'services.tasks.btn': 'View tasks',
    'services.reports.h': 'Reports',
    'services.reports.p': 'Indicators and history with CSV export for assessments and audits.',
    'services.reports.btn': 'Open report',

    // --- Contato (contato.html) ---
    'contact.title': 'EcoBrain.AI — Contact',
    'contact.meta': 'Working contact form (JavaScript validation) and a map with our location.',
    'contact.lead': 'Talk to the team. Since this is an academic project, submissions are simulated and saved locally (localStorage).',
    'contact.form.h': 'Send us a message',
    'contact.name': 'Name',
    'contact.ph.name': 'Your full name',
    'contact.email': 'Email',
    'contact.ph.email': 'you@email.com',
    'contact.message': 'Message',
    'contact.ph.message': 'How can we help?',
    'contact.send': 'Send',
    'contact.note': '*Data is not sent to any server. Academic simulation using local storage.',
    'contact.map.label': 'Map showing the approximate location',
    'contact.map.note': 'Demo location of our school on the map. Use gestures or the keyboard to navigate.',

    // --- App (app/app.html) ---
    'app.title': 'EcoBrain.AI — App (Prototype)',
    'app.meta': 'Prototype: CO₂e calculation, interactive dashboard, task checklist with progress tracking, and an exportable report.',
    'app.brand': 'Back to the main site',
    'app.prototype': 'Prototype',
    'app.tabmenu': 'Open tab menu',
    'app.toolbar': 'Project actions',
    'app.projects': 'Projects saved in this browser',
    'app.delete': 'Delete selected project',
    'app.new': 'New',
    'app.save': 'Save',
    'app.sidebar': 'Page navigation',
    'app.tab.data': '🧾 Data',
    'app.tab.tasks': '✅ Tasks',
    'app.tab.report': '📑 Report',
    'app.kpi.total': 'Total CO₂e (month)',
    'app.kpi.intensity': 'Intensity (kg/unit)',
    'app.kpi.tasks': 'Tasks completed',
    'app.sources': 'Emission Sources',
    'app.electricity': 'Electricity',
    'app.gas': 'Natural Gas',
    'app.sources.note': 'Relative share of each source in total emissions.',
    'app.progress': 'Plan Progress',
    'app.data.h': 'Input Data',
    'app.data.name': 'Project name',
    'app.data.name.ph': 'E.g.: EcoBrain – Alpha Factory 2025',
    'app.data.production': 'Production (units/month)',
    'app.data.electricity': 'Electricity (kWh)',
    'app.data.gas': 'Natural gas (m³)',
    'app.data.factors': 'Emission factors (edit)',
    'app.data.fe.electricity': 'Electricity — kgCO₂e/kWh',
    'app.data.fe.gas': 'Natural gas — kgCO₂e/m³',
    'app.data.factors.note': 'Illustrative values. Replace them with official factors (e.g., GHG Protocol, MCTI/SEEG) before using them with a real client.',
    'app.data.calc': 'Calculate',
    'app.data.recommend': 'Recommend Tasks',
    'app.scope1': 'Scope 1 (fuels)',
    'app.scope2': 'Scope 2 (electricity)',
    'app.totalkg': 'Total CO₂e (kg)',
    'app.tasks.h': 'Reduction Tasks',
    'app.tasks.intro': 'Check off each task as your factory puts it into practice — progress shows up on the\n          Dashboard. Not sure where to start? In the <strong>Data</strong> tab, the “Recommend Tasks” button\n          automatically opens the groups most relevant to your consumption profile.',
    'app.tasks.search': 'Search',
    'app.tasks.search.ph': 'E.g.: lighting, leak...',
    'app.tasks.area': 'Area',
    'app.tasks.all.f': 'All',
    'app.area.energia': 'Energy',
    'app.area.processo': 'Process',
    'app.area.manutencao': 'Maintenance',
    'app.area.gestao': 'Management',
    'app.tasks.cost': 'Cost',
    'app.tasks.all.m': 'All',
    'app.cost.baixo': 'Low',
    'app.cost.medio': 'Medium',
    'app.cost.alto': 'High',
    'app.tasks.clear': 'Clear completed',
    'app.tasks.empty': 'No tasks match these filters. Try clearing the search or changing the area/cost.',
    'app.report.h': 'Report',
    'app.report.csv': '⬇️ Export CSV',
    'app.report.pdf': '🖨️ Export / Print PDF',
    'app.report.quantity': 'Quantity',
    'app.report.factor': 'Factor',
    'app.report.summary': 'Plan Summary',
  };

  const STORAGE_KEY = 'eb_lang';
  let lang = localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'pt';

  // Guarda o conteúdo ORIGINAL (em português, vindo do HTML) de cada
  // elemento traduzido, para poder voltar ao português sem recarregar.
  const originalHTML = new WeakMap();   // elemento -> innerHTML original
  const originalAttrs = new WeakMap();  // elemento -> { atributo: valor original }

  /** Função usada pelos scripts: EB_tr('Texto', 'Text') */
  window.EB_tr = (pt, en) => (lang === 'en' ? en : pt);
  /** Idioma atual: 'pt' ou 'en' */
  window.EB_lang = () => lang;

  function translateElements() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      if (!originalHTML.has(el)) originalHTML.set(el, el.innerHTML);
      const key = el.dataset.i18n;
      const useEn = lang === 'en' && EN[key] !== undefined;
      el.innerHTML = useEn ? EN[key] : originalHTML.get(el);
    });

    document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      if (!originalAttrs.has(el)) originalAttrs.set(el, {});
      const saved = originalAttrs.get(el);
      el.dataset.i18nAttr.split(',').forEach((pair) => {
        const [attr, key] = pair.split(':').map((s) => s.trim());
        if (!(attr in saved)) saved[attr] = el.getAttribute(attr);
        const useEn = lang === 'en' && EN[key] !== undefined;
        el.setAttribute(attr, useEn ? EN[key] : saved[attr]);
      });
    });
  }

  // O botão mostra o idioma PARA O QUAL vai trocar ("EN" quando o
  // site está em português, "PT" quando está em inglês).
  function syncButton() {
    const btn = document.getElementById('langToggle');
    if (!btn) return;
    btn.textContent = lang === 'en' ? 'PT' : 'EN';
    const label = lang === 'en' ? 'Mudar para português' : 'Switch to English';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
    btn.setAttribute('lang', lang === 'en' ? 'pt-br' : 'en');
  }

  function apply() {
    document.documentElement.lang = lang === 'en' ? 'en' : 'pt-br';
    translateElements();
    syncButton();
  }

  function setLang(newLang) {
    lang = newLang === 'en' ? 'en' : 'pt';
    localStorage.setItem(STORAGE_KEY, lang);
    apply();
    // Avisa os outros scripts (ex.: app) para refazer os textos que
    // eles mesmos geram via JavaScript.
    document.dispatchEvent(new CustomEvent('eb:langchange', { detail: { lang } }));
  }
  window.EB_setLang = setLang;

  // Os scripts são carregados com "defer", então quando este código
  // roda o HTML já foi todo lido e os elementos existem.
  apply();

  const btn = document.getElementById('langToggle');
  if (btn) {
    btn.addEventListener('click', () => setLang(lang === 'en' ? 'pt' : 'en'));
  }

})();
