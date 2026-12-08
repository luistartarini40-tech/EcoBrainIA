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

    // --- Página inicial / landing page (index.html) ---
    'lp.title': 'EcoBrain.AI — Less waste, more efficiency for industry',
    'lp.meta': 'Try the EcoBrain.AI CO₂e emissions calculator: enter electricity, fuel and production data, see the estimate by source, get suggested actions and export the report. A platform in development for small and mid-sized manufacturers.',
    'lp.brand': 'EcoBrain.AI — home page',
    'lp.brand.top': 'EcoBrain.AI — back to top',
    'lp.menu.open': 'Open menu',
    'lp.nav.solution': 'Solution',
    'lp.nav.how': 'How it works',
    'lp.nav.benefits': 'Benefits',
    'lp.nav.try': 'Try the emissions calculator',
    'lp.pilot': 'Discuss a pilot',
    'lp.hero.how': 'See how it works',
    'lp.form.test.tag': 'Test form',
    'lp.form.title.test': 'Preview of the pilot form',
    'lp.form.test.notice': 'We don’t have an active contact channel yet. This form is only a demo: nothing you type is sent to the team or saved.',
    'lp.form.submit': 'Send',
    'lp.form.submit.test': 'Test the form (nothing is sent)',
    'lp.planned': 'Planned',
    'lp.status.live': 'Available in the prototype',
    'lp.status.live.short': 'Available',
    'lp.status.planned': 'Planned',
    'lp.how.lead': 'This is the flow you can already try in the calculator prototype.',
    'lp.how4.h': 'Export the report',
    'lp.how4.p': 'Download it as CSV or save it as PDF to share with your team.',
    'lp.how.note': 'No sign-up. Your data is saved only in your browser.',
    'lp.hero.status': 'Platform in development for Brazilian industry',
    'lp.hero.title': 'Less waste.<br><span class="accent">More efficiency.</span>',
    'lp.hero.lead': 'Estimate your facility’s monthly emissions and see where to start reducing them.',
    'lp.hero.p1': 'Emissions calculator ready to try',
    'lp.hero.p2': 'Electricity, natural gas and diesel',
    'lp.hero.p3': 'Built for industrial SMEs',
    'lp.dash.title': 'Overview · Sample plant',
    'lp.dash.illustrative': 'Illustrative data',
    'lp.dash.energy': 'Energy',
    'lp.dash.energy.v': '182.4 <small>MWh</small>',
    'lp.dash.energy.d': '−9.5% vs. last year',
    'lp.dash.cost': 'Operating cost',
    'lp.dash.cost.v': 'R$ 148.9 <small>k</small>',
    'lp.dash.cost.d': '−3.8% vs. last month',
    'lp.dash.co2': 'Emissions',
    'lp.dash.co2.v': '24.1 <small>tCO₂e</small>',
    'lp.dash.co2.d': '−6.0% vs. last month',
    'lp.dash.trend': 'Energy consumption trend · 12 months',
    'lp.dash.current': 'Current',
    'lp.dash.previous': 'Previous year',
    'lp.dash.caption': 'Conceptual dashboard preview — operating costs are a planned feature. All values are illustrative.',
    'lp.ben.title': 'See clearly where your operation spends more than it should.',
    'lp.ben1.h': 'Identify waste',
    'lp.ben1.p': 'See which sources — electricity, natural gas and diesel — weigh most on your emissions. Water monitoring is planned.',
    'lp.ben2.h': 'Optimize operating costs',
    'lp.ben2.p': 'The platform will connect consumption and expenses to help prioritize the actions with the greatest savings potential.',
    'lp.ben3.h': 'Track your environmental indicators',
    'lp.ben3.p': 'Estimate CO₂e emissions by scope and per unit produced, and export a report as CSV or PDF.',
    'lp.how.title': 'From consumption to report, in four steps.',
    'lp.how1.h': 'Enter your data',
    'lp.how1.p': 'Electricity, natural gas and diesel consumption, plus the month’s production.',
    'lp.how2.h': 'See the emissions estimate',
    'lp.how2.p': 'Total CO₂e, scopes 1 and 2, each source’s share and intensity per unit produced.',
    'lp.how3.h': 'Get suggested actions',
    'lp.how3.p': 'Up to three checklist actions, each explained using your numbers.',
    'lp.sol.title': 'One dashboard for consumption, costs and environmental impact.',
    'lp.sol.lead': 'This is the platform we are building. The emissions calculator and the action plan can already be tried; water, operating costs, historical comparisons and anomaly alerts are planned features.',
    'lp.sol.caption': 'Conceptual preview of the platform in development. Items marked as planned do not exist yet. Illustrative data.',
    'lp.app.overview': 'Overview',
    'lp.app.water': 'Water',
    'lp.app.costs': 'Costs',
    'lp.app.plan': 'Action plan',
    'lp.app.crumb': 'Sample plant · June',
    'lp.app.electricity': 'Electricity',
    'lp.app.k1.v': '188 <small>MWh</small>',
    'lp.app.k1.d': '−8.3% vs. Jun/2025',
    'lp.app.k2.v': '1,240 <small>m³</small>',
    'lp.app.k2.d': '−5.1% vs. Jun/2025',
    'lp.app.opex': 'Operating expenses',
    'lp.app.k3.v': 'R$ 152.3 <small>k</small>',
    'lp.app.k3.d': '−2.7% vs. Jun/2025',
    'lp.app.emissions': 'Carbon emissions',
    'lp.app.k4.v': '24.8 <small>tCO₂e</small>',
    'lp.app.k4.d': '−7.9% vs. Jun/2025',
    'lp.app.history': 'Historical comparison · Energy (MWh)',
    'lp.m.feb': 'Feb',
    'lp.m.apr': 'Apr',
    'lp.m.may': 'May',
    'lp.app.anomalies': 'Possible anomalies',
    'lp.app.a1.h': 'Night-time consumption above normal',
    'lp.app.a1.p': 'Energy · Line 2 · +18% vs. average',
    'lp.app.a2.h': 'Weekend water spike',
    'lp.app.a2.p': 'Water · Washing · +12% vs. average',
    'lp.app.plan.title': 'Environmental action plan',
    'lp.app.t1': 'Fix compressed air leaks',
    'lp.app.t2': 'Adjust lighting schedules',
    'lp.app.t3': 'Reuse washing water',
    'lp.app.electricity.f': 'Electricity consumption',
    'lp.app.water.f': 'Water consumption',
    'lp.app.history.f': 'Historical comparisons',
    'lp.app.anomalies.f': 'Alerts for possible anomalies',
    'lp.app.plan.f': 'Environmental action plans',
    'lp.aud.eyebrow': 'Who it’s for',
    'lp.aud.title': 'Designed for companies that manufacture in Brazil.',
    'lp.aud1.h': 'Industrial companies',
    'lp.aud1.p': 'Small and mid-sized plants that want to estimate emissions from energy and fuel use without relying on scattered spreadsheets. Water and costs are planned.',
    'lp.aud2.h': 'Manufacturers',
    'lp.aud2.p': 'Operations with production lines that need to see consumption by process and per unit produced.',
    'lp.aud3.h': 'Environmental consultancies',
    'lp.aud3.p': 'Professionals who work with several clients and need organized, comparable indicators.',
    'lp.cta.title': 'Your company can produce more while wasting less.',
    'lp.cta.lead': 'Try the calculator with the numbers from an energy bill and a fuel bill. It takes a few minutes and needs no sign-up.',
    'lp.form.name': 'Name',
    'lp.form.name.ph': 'Your full name',
    'lp.form.company': 'Company',
    'lp.form.company.ph': 'Company name',
    'lp.form.email': 'Work email',
    'lp.form.email.ph': 'you@company.com',
    'lp.form.phone': 'Phone',
    'lp.form.legal': 'By submitting, you agree to our <a href="privacidade.html">Privacy policy</a>.',
    'lp.footer.tagline': 'Consumption intelligence for a more efficient industry.',
    'lp.footer.nav': 'Footer links',
    'lp.footer.privacy': 'Privacy policy',
    'lp.footer.terms': 'Terms of use',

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
    'app.sources.note': 'Share of each source in total emissions (kg CO₂e and % of total).',
    'app.sources.illustrative': 'Calculated with illustrative emission factors.',
    'app.progress': 'Plan Progress',
    'app.data.h': 'Input Data',
    'app.data.name': 'Project name',
    'app.data.name.ph': 'E.g.: EcoBrain – Alpha Factory 2025',
    'app.data.production': 'Production (units/month)',
    'app.data.electricity': 'Electricity (kWh)',
    'app.data.gas': 'Natural gas (m³)',
    'app.data.factors': 'Emission factors (edit)',
    'app.data.fe.electricity': 'Electricity — kg CO₂e/kWh',
    'app.data.fe.gas': 'Natural gas — kg CO₂e/m³',
    'app.data.factors.note': 'The default values are illustrative and have no official source. When you use an official factor (e.g., GHG Protocol, MCTI/SEEG), enter its source, reference year and region — they appear in the report.',
    'app.data.fe.source': 'Source (optional)',
    'app.data.fe.source.ph': 'E.g.: agency or publication',
    'app.data.fe.year': 'Reference year',
    'app.data.fe.year.ph': 'E.g.: 2024',
    'app.data.fe.region': 'Region',
    'app.data.fe.region.ph': 'E.g.: Brazil',
    'app.data.calc': 'Calculate',
    'app.data.recommend': 'Recommend Tasks',
    'app.scope1': 'Scope 1 (fuels)',
    'app.scope2': 'Scope 2 (electricity)',
    'app.totalkg': 'Total CO₂e (kg)',
    'app.tasks.h': 'Reduction Tasks',
    'app.tasks.intro': 'Check off each task as your factory puts it into practice — progress shows up on the\n          Dashboard. Not sure where to start? In the <strong>Data</strong> tab, the “Recommend Tasks” button opens the groups\n          most relevant to your consumption profile and highlights up to three actions, with the reason for each.',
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
    'app.demo.label': 'Demo data',
    'app.demo.text': 'these results come from a fictional example: 50,000 kWh of electricity, 10,000 m³ of natural gas, 2,000 L of diesel and 10,000 units produced in the month, using illustrative emission factors (total: 28.61 t CO₂e).',
    'app.demo.edited.label': 'Edited demo',
    'app.demo.edited.text': 'you changed some values of the demo example. The values you did not change are still fictional.',
    'app.demo.start': 'Start with my data',
    'app.empty.text': 'No calculation yet. Fill in the input data and click Calculate.',
    'app.empty.go': 'Fill in data',
    'app.empty.demo': 'See the example',
    'app.reco.title': 'Suggested actions for your data',
    'app.reco.close': 'Close',
    'app.reco.filters': 'The search, area and cost filters were cleared to show the suggestions.',
    'app.data.month': 'Reference month (optional)',
    'app.data.month.ph': 'YYYY-MM',
    'app.report.kicker': 'Emissions report · EcoBrain.AI',
    'app.report.project': 'Project',
    'app.report.month': 'Reference month',
    'app.report.origin': 'Data origin',
    'app.stale': 'Your input data has changed. The results shown are from the last valid calculation.',
    'app.stale.btn': 'Recalculate now',
    'app.intensity.note': 'Enter production (units/month) to calculate it.',
    'app.data.hint': 'Consumption fields are required — use 0 when there is no consumption. Production is optional, but without it the intensity per unit is unavailable.',
    'app.report.production': 'Production (units/month)',
    'app.report.intensity': 'Intensity (kg CO₂e/unit)',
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
