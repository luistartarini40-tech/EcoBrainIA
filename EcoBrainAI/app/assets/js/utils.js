/* ============================================================
   UTILS.JS — Validação, cálculo de emissões e exibição dos resultados
   ------------------------------------------------------------
   Este é o arquivo mais importante do app: é aqui que a "conta"
   de CO₂e é feita. Tudo passa por UM caminho só:

     EB_runCalculation()  → valida os campos → calcula → mostra

   Calcular, Recomendar Tarefas, Exportar CSV/PDF, Salvar e Abrir
   projeto usam essa mesma função. Assim nenhum botão consegue
   "pular" a validação e mostrar um resultado com valores negativos
   ou inválidos (antes, "Recomendar Tarefas" aceitava consumo
   negativo porque não passava pela validação do formulário).

   Regras de validação:
     - consumo (eletricidade, gás, diesel): obrigatório, número ≥ 0
       (use 0 quando não houver consumo);
     - fatores de emissão: obrigatórios, número ≥ 0 — um fator 0 é
       respeitado como 0 (não é trocado pelo valor padrão);
     - produção: opcional, número ≥ 0. Vazia ou 0 → o total continua
       sendo calculado, mas a intensidade fica "indisponível".

   Funções globais usadas pelos outros arquivos:
     EB_runCalculation(opts) → valida e calcula; devolve
                               { values, result } ou null se inválido
     EB_validateInputs()     → só valida (sem mexer na tela)
     EB_renderResults()      → redesenha os resultados (ex.: troca de idioma)
     EB_collect()            → dados do projeto para salvar/exportar
     EB_fill(projeto)        → preenche a tela com um projeto salvo
     EB_fmt(n, casas)        → formata número no idioma atual
   ============================================================ */

// Atalho curto para document.getElementById
const $ = (id) => document.getElementById(id);

const CONSUMPTION_FIELDS = ['electricity', 'gas', 'diesel'];
const FACTOR_FIELDS = ['fe_electricity', 'fe_gas', 'fe_diesel'];
const NUMBER_FIELDS = ['production', ...CONSUMPTION_FIELDS, ...FACTOR_FIELDS];
// Ano de referência (opcional) de cada fator: year_fe_electricity...
const YEAR_FIELDS = FACTOR_FIELDS.map((id) => 'year_' + id);
const ERROR_FIELDS = ['referenceMonth', ...NUMBER_FIELDS, ...YEAR_FIELDS];

// Fatores padrão do protótipo — ILUSTRATIVOS, sem fonte oficial.
// Não há fonte, ano ou região para eles: por isso aparecem como
// "Valor ilustrativo" até a pessoa informar um fator com origem.
const DEFAULT_FACTORS = { fe_electricity: 0.085, fe_gas: 1.9, fe_diesel: 2.68 };
// Unidade de cada fator — a mesma no formulário, no relatório, no CSV e no PDF
const FACTOR_UNITS = { fe_electricity: 'kg CO₂e/kWh', fe_gas: 'kg CO₂e/m³', fe_diesel: 'kg CO₂e/L' };
window.EB_FACTOR_UNITS = FACTOR_UNITS;

// Escapa texto digitado pela pessoa antes de colocar em innerHTML
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Estado do último cálculo válido. "dirty" = os campos mudaram
// depois desse cálculo (a tela avisa que os números estão antigos).
window.EB_state = { values: null, result: null, dirty: false };

/* ---------- Formatação de números no idioma atual ---------- */
// pt: 28.610,00 · en: 28,610.00
window.EB_fmt = function (n, minDigits = 0, maxDigits = minDigits) {
  const locale = window.EB_lang && EB_lang() === 'en' ? 'en-US' : 'pt-BR';
  return new Intl.NumberFormat(locale, { minimumFractionDigits: minDigits, maximumFractionDigits: maxDigits }).format(n);
};
const fmt = (...args) => window.EB_fmt(...args);

/**
 * EB_fmtPrecise(n) — mostra o número com TODA a precisão necessária
 * para reconhecer o valor digitado (até 10 algarismos significativos),
 * no formato do idioma: 0,00004 continua 0,00004 (antes aparecia 0).
 * Valores muito pequenos ou muito grandes vão em notação científica
 * (ex.: 4 × 10⁻⁷). Zero é sempre "0".
 */
const SUPERSCRIPT = { '-': '⁻', '+': '', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
window.EB_fmtPrecise = function (n) {
  if (n === 0) return '0';
  const locale = window.EB_lang && EB_lang() === 'en' ? 'en-US' : 'pt-BR';
  const sig = (x) => new Intl.NumberFormat(locale, { maximumSignificantDigits: 10 }).format(x);
  const a = Math.abs(n);
  if (a >= 1e-6 && a < 1e15) return sig(n);
  const [mantissa, exp] = n.toExponential().split('e');
  return `${sig(Number(mantissa))} × 10${exp.split('').map((c) => SUPERSCRIPT[c]).join('')}`;
};
const fmtPrecise = (n) => window.EB_fmtPrecise(n);

// kg CO₂e com 2 casas; abaixo de 0,005 kg (que viraria "0,00"),
// mostra o valor exato para não esconder um resultado diferente de zero.
const fmtKg = (n) => (n !== 0 && Math.abs(n) < 0.005 ? fmtPrecise(n) : fmt(n, 2));
window.EB_fmtKg = fmtKg;

/* ---------- Leitura e validação dos campos ---------- */

// Lê um campo numérico SEM inventar valores: vazio → null,
// texto que não é número → NaN (para virar erro, não zero).
function readNumber(id) {
  const el = $(id);
  if (el.validity && el.validity.badInput) return NaN;
  const txt = String(el.value).trim();
  if (txt === '') return null;
  const n = Number(txt);
  return Number.isFinite(n) ? n : NaN;
}

// Fonte, ano e região de cada fator, como estão nos campos agora.
function readFactorMeta() {
  const meta = {};
  FACTOR_FIELDS.forEach((id) => {
    const year = $('year_' + id).value.trim();
    meta[id] = {
      source: $('src_' + id).value.trim(),
      year: /^\d{4}$/.test(year) ? Number(year) : null,
      region: $('region_' + id).value.trim(),
    };
  });
  return meta;
}

/**
 * EB_factorInfo(id, valor, meta) — texto curto sobre a origem do
 * fator, mostrado no formulário, no relatório e no CSV:
 *   - com fonte/ano/região informados → "Fonte: X · 2024 · Brasil"
 *   - valor padrão sem fonte          → "Valor ilustrativo · sem fonte oficial"
 *   - outro valor sem fonte           → "Fonte não informada"
 * Nunca inventa uma fonte.
 */
function factorInfo(id, value, meta) {
  const m = meta || {};
  if (m.source || m.year || m.region) {
    const parts = [m.source ? `${EB_tr('Fonte', 'Source')}: ${m.source}` : EB_tr('Fonte não informada', 'Source not provided')];
    if (m.year) parts.push(String(m.year));
    if (m.region) parts.push(m.region);
    return parts.join(' · ');
  }
  if (value === DEFAULT_FACTORS[id]) return EB_tr('Valor ilustrativo · sem fonte oficial', 'Illustrative value · no official source');
  return EB_tr('Fonte não informada', 'Source not provided');
}
window.EB_factorInfo = factorInfo;

// Fatores que de fato entraram na conta (consumo da fonte > 0)
const CONSUMPTION_OF = { fe_electricity: 'electricity', fe_gas: 'gas', fe_diesel: 'diesel' };
const usedFactors = (v) => FACTOR_FIELDS.filter((id) => v[CONSUMPTION_OF[id]] > 0);
const hasReference = (m) => !!(m && (m.source || m.year || m.region));

// Algum fator usado no cálculo é o ilustrativo, sem fonte?
const usesIllustrative = (v) =>
  usedFactors(v).some((id) => v[id] === DEFAULT_FACTORS[id] && !hasReference(v.meta[id]));
window.EB_usesIllustrativeFactors = usesIllustrative;

/** Atualiza o texto de origem embaixo de cada fator (aba Dados). */
function updateFactorMeta() {
  const meta = readFactorMeta();
  FACTOR_FIELDS.forEach((id) => {
    const v = readNumber(id);
    $('meta_' + id).textContent = factorInfo(id, v, meta[id]);
  });
}
window.EB_updateFactorMeta = updateFactorMeta;

function fieldLabel(id) {
  const labels = {
    referenceMonth: EB_tr('Mês de referência', 'Reference month'),
    year_fe_electricity: EB_tr('Ano do fator da eletricidade', 'Electricity factor year'),
    year_fe_gas: EB_tr('Ano do fator do gás natural', 'Natural gas factor year'),
    year_fe_diesel: EB_tr('Ano do fator do diesel', 'Diesel factor year'),
    production: EB_tr('Produção', 'Production'),
    electricity: EB_tr('Eletricidade', 'Electricity'),
    gas: EB_tr('Gás natural', 'Natural gas'),
    diesel: 'Diesel',
    fe_electricity: EB_tr('Fator da eletricidade', 'Electricity factor'),
    fe_gas: EB_tr('Fator do gás natural', 'Natural gas factor'),
    fe_diesel: EB_tr('Fator do diesel', 'Diesel factor'),
  };
  return labels[id] || id;
}

function errorMessage(err) {
  if (err.code === 'required') {
    return FACTOR_FIELDS.includes(err.id)
      ? EB_tr('Informe o fator de emissão.', 'Enter the emission factor.')
      : EB_tr('Campo obrigatório. Use 0 se não houver consumo.', 'Required. Use 0 if there is no consumption.');
  }
  if (err.code === 'negative') return EB_tr('O valor não pode ser negativo.', 'The value cannot be negative.');
  if (err.code === 'overflow') {
    return EB_tr('Valor grande demais: o resultado passa do limite que o cálculo consegue representar. Confira o número digitado.',
      'Value too large: the result exceeds what the calculation can represent. Check the number you entered.');
  }
  if (err.code === 'month') return EB_tr('Use o formato AAAA-MM (ex.: 2026-06).', 'Use the YYYY-MM format (e.g., 2026-06).');
  if (err.code === 'year') return EB_tr('Use um ano com 4 dígitos, entre 1900 e 2100.', 'Use a 4-digit year between 1900 and 2100.');
  return EB_tr('Digite um número válido.', 'Enter a valid number.');
}

/**
 * EB_validateInputs() — confere todos os campos numéricos.
 * Devolve { ok, values, errors }. "values" só traz números válidos
 * (ou null para a produção vazia) — é exatamente o que o cálculo,
 * a tela e as exportações usam.
 */
// Mês de referência: opcional; "AAAA-MM" (o <input type="month"> já
// entrega nesse formato; em navegadores sem esse campo, a pessoa digita).
function readMonth() {
  const el = $('referenceMonth');
  const txt = el.value.trim();
  if (el.validity.badInput) return NaN;
  if (txt === '') return null;
  const m = /^(\d{4})-(\d{2})$/.exec(txt);
  return m && +m[2] >= 1 && +m[2] <= 12 ? txt : NaN;
}

function validateInputs() {
  const values = {};
  const errors = [];
  const month = readMonth();
  if (Number.isNaN(month)) errors.push({ id: 'referenceMonth', code: 'month' });
  values.referenceMonth = Number.isNaN(month) ? null : month;
  NUMBER_FIELDS.forEach((id) => {
    const required = id !== 'production';
    const v = readNumber(id);
    if (v === null) {
      if (required) errors.push({ id, code: 'required' });
      values[id] = null;
    } else if (Number.isNaN(v)) {
      errors.push({ id, code: 'invalid' });
    } else if (v < 0) {
      errors.push({ id, code: 'negative' });
    } else {
      values[id] = v;
    }
  });
  // Ano de referência dos fatores: opcional, mas se preenchido tem
  // que ser um ano de verdade (4 dígitos).
  YEAR_FIELDS.forEach((id) => {
    const el = $(id);
    const y = el.value.trim();
    const bad = el.validity.badInput || (y !== '' && !(/^\d{4}$/.test(y) && +y >= 1900 && +y <= 2100));
    if (bad) errors.push({ id, code: 'year' });
  });
  values.meta = readFactorMeta();
  return { ok: errors.length === 0, values, errors };
}
window.EB_validateInputs = validateInputs;

/* ---------- Mensagens de erro na tela ---------- */

let shownErrors = [];   // erros visíveis agora (refeitos ao trocar o idioma)
let shownContext = 'calc';

function clearErrors() {
  ERROR_FIELDS.forEach((id) => {
    const input = $(id);
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
    const err = $('err-' + id);
    err.textContent = '';
    err.hidden = true;
  });
  $('formErrors').hidden = true;
  $('formErrors').textContent = '';
  shownErrors = [];
}

function contextIntro(context) {
  const intros = {
    calc: EB_tr('Não foi possível calcular.', 'Could not calculate.'),
    recommend: EB_tr('Não foi possível recomendar tarefas.', 'Could not recommend tasks.'),
    export: EB_tr('Não foi possível exportar o relatório.', 'Could not export the report.'),
    save: EB_tr('O projeto não foi salvo.', 'The project was not saved.'),
    open: EB_tr('Este projeto salvo tem valores inválidos — nenhum resultado foi calculado.', 'This saved project has invalid values — no result was calculated.'),
  };
  return intros[context] || intros.calc;
}

/**
 * showErrors(errors, { focus, context }) — marca cada campo com
 * problema (borda vermelha + mensagem logo abaixo) e mostra um
 * resumo acima dos botões. Com focus=true, leva a pessoa até a aba
 * Dados e coloca o cursor no primeiro campo com erro — abrindo a
 * seção "Fatores de emissão" se o erro estiver escondido lá dentro.
 */
function showErrors(errors, { focus = true, context = 'calc' } = {}) {
  clearErrors();
  shownErrors = errors;
  shownContext = context;
  if (!errors.length) return;

  errors.forEach((err) => {
    const input = $(err.id);
    const errEl = $('err-' + err.id);
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', errEl.id);
    errEl.textContent = errorMessage(err);
    errEl.hidden = false;
  });

  const names = errors.map((e) => fieldLabel(e.id)).join(', ');
  const summary = $('formErrors');
  summary.textContent = `${contextIntro(context)} ${EB_tr('Corrija os campos destacados:', 'Fix the highlighted fields:')} ${names}.`;
  summary.hidden = false;

  // Se algum fator inválido está dentro da seção recolhida, abre a seção
  const details = document.querySelector('#calcForm details.advanced');
  if (details && errors.some((e) => FACTOR_FIELDS.includes(e.id) || YEAR_FIELDS.includes(e.id))) details.open = true;

  if (focus) {
    if (window.EB_showTab) EB_showTab('dados');
    const first = $(errors[0].id);
    first.focus();
    first.scrollIntoView({ block: 'center' });
  }
}
window.EB_showErrors = showErrors;
// Refaz as mensagens visíveis (ex.: depois de trocar o idioma)
window.EB_refreshErrors = () => showErrors(shownErrors, { focus: false, context: shownContext });

/* ---------- Cálculo ---------- */

/**
 * compute(v) — a conta em si, sem mexer na tela.
 * Emissões por fonte = consumo × fator (kg CO₂e).
 * Escopo 1 = combustão direta (gás + diesel); Escopo 2 = eletricidade
 * comprada — divisão usada pelo GHG Protocol.
 * Intensidade = total ÷ produção; sem produção (vazia ou 0) → null.
 */
function compute(v) {
  const ele_kg = v.electricity * v.fe_electricity;
  const gas_kg = v.gas * v.fe_gas;
  const diesel_kg = v.diesel * v.fe_diesel;
  const scope2_kg = ele_kg;
  const scope1_kg = gas_kg + diesel_kg;
  const total_kg = scope1_kg + scope2_kg;
  const intensity = v.production > 0 ? total_kg / v.production : null;
  return { ele_kg, gas_kg, diesel_kg, scope1_kg, scope2_kg, total_kg, intensity };
}
window.EB_compute = compute;

/** Campos responsáveis por um resultado que não é um número finito. */
function nonFiniteErrors(v, r) {
  const sources = [['electricity', 'ele_kg'], ['gas', 'gas_kg'], ['diesel', 'diesel_kg']];
  let ids = sources.filter(([, kg]) => !Number.isFinite(r[kg])).map(([id]) => id);
  if (!ids.length && !Number.isFinite(r.total_kg)) {
    // cada fonte cabe, mas a soma estoura: marca as fontes com emissão
    ids = sources.filter(([, kg]) => r[kg] !== 0).map(([id]) => id);
  }
  const errors = ids.map((id) => ({ id, code: 'overflow' }));
  if (!errors.length && r.intensity !== null && !Number.isFinite(r.intensity)) {
    errors.push({ id: 'production', code: 'overflow' });
  }
  return errors;
}

/**
 * EB_runCalculation({ focus, context }) — o ÚNICO caminho para
 * calcular. Se algum campo for inválido, mostra os erros e devolve
 * null (quem chamou não segue adiante). Se tudo estiver certo,
 * calcula, guarda em EB_state e atualiza a tela.
 */
window.EB_runCalculation = function ({ focus = true, context = 'calc' } = {}) {
  const check = validateInputs();
  if (!check.ok) {
    showErrors(check.errors, { focus, context });
    return null;
  }
  clearErrors();
  // Origem dos dados usados NESTE cálculo (demo.js) — é ela que vai
  // para o relatório, o CSV e o PDF.
  check.values.origin = window.EB_currentOrigin ? EB_currentOrigin() : 'unknown';
  const result = compute(check.values);
  // Números enormes (ex.: 1e308 × 2) estouram para Infinity e geram
  // NaN nos percentuais. Nada é mostrado, recomendado, salvo ou
  // exportado: aparece um erro, e um resultado válido anterior que
  // esteja na tela continua lá, com o aviso de desatualizado.
  const overflow = nonFiniteErrors(check.values, result);
  if (overflow.length) {
    showErrors(overflow, { focus, context });
    return null;
  }
  EB_state.values = check.values;
  EB_state.result = result;
  EB_state.dirty = false;
  renderResults();
  return { values: check.values, result };
};

/* ---------- Exibição dos resultados ---------- */

// Toneladas com 2 casas; menos de 5 kg (que viraria "0,00 t") vai em kg
const tons = (kg) => (kg !== 0 && Math.abs(kg) < 5 ? fmtKg(kg) + ' kg' : fmt(kg / 1000, 2) + ' t');
const intensityText = (r) => {
  if (r.intensity === null) return EB_tr('Intensidade indisponível', 'Intensity unavailable');
  return r.intensity !== 0 && Math.abs(r.intensity) < 0.0005 ? fmtPrecise(r.intensity) : fmt(r.intensity, 3);
};
window.EB_intensityText = intensityText;

function productionText(v) {
  if (v.production === null) return EB_tr('Não informada', 'Not provided');
  return fmtPrecise(v.production) + ' ' + EB_tr('unid.', 'units');
}
window.EB_productionText = productionText;

/** "2026-06" → "Junho de 2026" / "June 2026"; vazio → "Não informado". */
function monthText(month) {
  if (!month) return EB_tr('Não informado', 'Not specified');
  const [y, m] = month.split('-').map(Number);
  const locale = EB_lang() === 'en' ? 'en-US' : 'pt-BR';
  const txt = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)));
  return txt.charAt(0).toUpperCase() + txt.slice(1);
}
window.EB_monthText = monthText;

const projectText = () => $('projectName').value.trim() || EB_tr('Sem nome', 'Untitled');
function originText(origin) {
  const labels = {
    demo: EB_tr('Dados de demonstração', 'Demo data'),
    'edited-demo': EB_tr('Exemplo editado', 'Edited demo'),
    user: EB_tr('Informados pelo usuário', 'Entered by the user'),
  };
  return labels[origin] || EB_tr('Origem não registrada', 'Origin not recorded');
}
window.EB_projectText = projectText;
window.EB_originText = originText;

/** Cabeçalho do relatório (projeto, mês de referência, origem) — vai para o PDF. */
function renderReportHead(v) {
  $('repProject').textContent = projectText();
  // Mês do último cálculo válido; sem cálculo, o que está no campo
  const typed = readMonth();
  const month = v ? v.referenceMonth : (Number.isNaN(typed) ? null : typed);
  $('repMonth').textContent = monthText(month);
  // Origem dos dados do cálculo mostrado; sem cálculo, a do formulário
  $('repOrigin').textContent = originText(v ? v.origin : (window.EB_currentOrigin ? EB_currentOrigin() : null));
  const note = reportNote(v);
  $('repNote').textContent = note || '';
  $('repNote').hidden = !note;
}

/**
 * EB_reportNote(v) — aviso do relatório/CSV/PDF: é uma ESTIMATIVA do
 * protótipo, não um inventário de emissões verificado. Mais explícito
 * quando algum fator usado é o ilustrativo (sem fonte).
 */
function reportNote(v) {
  if (!v) return '';
  if (usesIllustrative(v)) {
    return EB_tr('Estimativa feita com fatores de emissão ilustrativos, sem fonte oficial. Não é um inventário de emissões verificado.',
      'Estimate made with illustrative emission factors that have no official source. This is not a verified emissions inventory.');
  }
  if (usedFactors(v).some((id) => !hasReference(v.meta[id]))) {
    return EB_tr('Estimativa feita com fatores sem fonte informada. Não é um inventário de emissões verificado.',
      'Estimate made with factors whose source was not provided. This is not a verified emissions inventory.');
  }
  return EB_tr('Estimativa calculada pelo protótipo com os fatores e as fontes informados. Não é um inventário de emissões verificado.',
    'Estimate calculated by the prototype with the factors and sources provided. This is not a verified emissions inventory.');
}
window.EB_reportNote = reportNote;
window.EB_renderReportHead = () => renderReportHead(EB_state.values);

/**
 * EB_shares(r) — participação de cada fonte no TOTAL de emissões
 * (0 a 100). Com total zero não existe participação: devolve null
 * (a tela mostra "—", nunca NaN ou Infinity).
 */
function shares(r) {
  if (!r || !(r.total_kg > 0)) return null;
  return {
    ele: (r.ele_kg / r.total_kg) * 100,
    gas: (r.gas_kg / r.total_kg) * 100,
    diesel: (r.diesel_kg / r.total_kg) * 100,
  };
}
window.EB_shares = shares;

/**
 * Barras "Fontes de Emissão" (Dashboard). Cada barra mostra
 * emissões da fonte ÷ emissões totais — antes, a maior fonte virava
 * 100% e as outras eram medidas em relação a ela, o que não batia
 * com o texto "participação no total". O valor em kg CO₂e e o % vão
 * escritos ao lado, para ler o gráfico sem depender da barra/cor.
 */
function renderSources(v, r) {
  const sh = shares(r);
  [['Ele', 'ele', 'ele_kg'], ['Gas', 'gas', 'gas_kg'], ['Diesel', 'diesel', 'diesel_kg']].forEach(([suffix, key, kgKey]) => {
    const pct = sh ? sh[key] : null;
    $('bar' + suffix).style.width = pct === null ? '0%' : pct.toFixed(2) + '%';
    $('val' + suffix).textContent = !r
      ? '—'
      : `${r[kgKey] !== 0 && Math.abs(r[kgKey]) < 0.01 ? fmtPrecise(r[kgKey]) : fmt(r[kgKey], 0, 2)} kg CO₂e · ${pct === null ? '—' : fmt(pct, 1) + '%'}`;
  });
  $('sourcesFactorNote').hidden = !(r && v && usesIllustrative(v));
}

/** Tabela do relatório (aba "Relatório"). */
function renderReportTable(v, r) {
  const body = $('reportBody');
  if (!r) {
    body.innerHTML = `<tr><td colspan="4" class="muted">${EB_tr('Sem cálculo. Preencha os dados e clique em Calcular.', 'No calculation yet. Fill in the data and click Calculate.')}</td></tr>`;
    $('reportTotal').textContent = '—';
    return;
  }
  const rows = [
    [EB_tr('Eletricidade (kWh)', 'Electricity (kWh)'), v.electricity, 'fe_electricity', FACTOR_UNITS.fe_electricity, r.ele_kg],
    [EB_tr('Gás natural (m³)', 'Natural gas (m³)'), v.gas, 'fe_gas', FACTOR_UNITS.fe_gas, r.gas_kg],
    ['Diesel (L)', v.diesel, 'fe_diesel', FACTOR_UNITS.fe_diesel, r.diesel_kg],
  ];
  // Fator + origem do fator (fonte/ano/região, ou "ilustrativo").
  // data-label = nome da coluna, usado no celular, onde a tabela vira
  // uma lista empilhada (ver painel.css) e cada valor leva seu rótulo.
  const h = {
    qty: EB_tr('Quantidade', 'Quantity'),
    fe: EB_tr('Fator', 'Factor'),
    kg: 'CO₂e (kg)',
  };
  body.innerHTML = rows
    .map(([name, qty, feId, unit, kg]) =>
      `<tr><th scope="row" class="row-name">${name}</th><td data-label="${h.qty}"><span class="cell">${fmtPrecise(qty)}</span></td>` +
      `<td data-label="${h.fe}"><span class="cell">${fmtPrecise(v[feId])} ${unit}<small class="factor-src">${esc(factorInfo(feId, v[feId], v.meta[feId]))}</small></span></td>` +
      // A conta escrita embaixo do resultado: quantidade × fator = kg
      `<td data-label="${h.kg}"><span class="cell">${fmtKg(kg)}<small class="calc-trace">${fmtPrecise(qty)} × ${fmtPrecise(v[feId])} = ${fmtKg(kg)}</small></span></td></tr>`)
    .join('');
  $('reportTotal').textContent = fmtKg(r.total_kg);
}

/**
 * EB_renderResults() — escreve o último cálculo válido (EB_state)
 * em todos os lugares da tela. Sem cálculo válido, mostra "—".
 */
function renderResults() {
  const { values: v, result: r } = EB_state;
  const dash = '—';

  $('kpiTotal').textContent = r ? tons(r.total_kg) : dash;
  $('kpiIntensity').textContent = r ? intensityText(r) : dash;
  $('kpiIntensityNote').hidden = !(r && r.intensity === null);
  $('scope1').textContent = r ? tons(r.scope1_kg) : dash;
  $('scope2').textContent = r ? tons(r.scope2_kg) : dash;
  $('totalKg').textContent = r ? fmtKg(r.total_kg) : dash;

  $('sumTotal').textContent = r ? fmtKg(r.total_kg) + ' kg CO₂e' : dash;
  $('sumScope1').textContent = r ? fmtKg(r.scope1_kg) + ' kg CO₂e' : dash;
  $('sumScope2').textContent = r ? fmtKg(r.scope2_kg) + ' kg CO₂e' : dash;
  $('sumProduction').textContent = r ? productionText(v) : dash;
  $('sumIntensity').textContent = r ? intensityText(r) : dash;

  renderSources(v, r);
  renderReportTable(v, r);
  renderReportHead(v);
  updateFactorMeta();
  $('staleNotice').hidden = !(r && EB_state.dirty);
  if (window.EB_syncNotices) EB_syncNotices(); // demo.js — aviso de exemplo / estado vazio
}
window.EB_renderResults = renderResults;

/** Apaga o resultado mostrado (ex.: projeto aberto com valores inválidos). */
function resetResults() {
  EB_state.values = null;
  EB_state.result = null;
  EB_state.dirty = false;
  renderResults();
}
window.EB_resetResults = resetResults;

/**
 * EB_markDirty() — chamado quando um campo do formulário muda.
 * Se já existe um resultado na tela, avisa que ele é do cálculo
 * anterior; e refaz a mensagem de erro dos campos que estavam
 * marcados como inválidos (para sumir assim que forem corrigidos).
 */
window.EB_markDirty = function () {
  if (EB_state.result) {
    EB_state.dirty = true;
    $('staleNotice').hidden = false;
  }
  if (shownErrors.length) {
    const ids = new Set(shownErrors.map((e) => e.id));
    const still = validateInputs().errors.filter((e) => ids.has(e.id));
    showErrors(still, { focus: false, context: shownContext });
  }
};

/* ---------- Projeto: coletar / preencher / limpar ---------- */

/**
 * EB_collect() — junta os dados do projeto atual para salvar ou
 * exportar: campos (número, ou null quando vazio), estado das
 * tarefas e o último cálculo válido (null se não houver ou se os
 * campos mudaram depois dele). Não altera a tela.
 */
window.EB_collect = function () {
  const num = (id) => {
    const v = readNumber(id);
    return v === null || Number.isNaN(v) ? null : v;
  };
  const month = readMonth();
  const data = { projectName: $('projectName').value.trim(), referenceMonth: Number.isNaN(month) ? null : month, tasks: [] };
  NUMBER_FIELDS.forEach((id) => (data[id] = num(id)));
  data.factorMeta = readFactorMeta(); // fonte/ano/região de cada fator

  document.querySelectorAll('#taskAccordion .task-item').forEach((it) => {
    const input = it.querySelector('input[type="checkbox"]');
    const title = it.querySelector('label').innerText;
    data.tasks.push({ id: input.id, title, done: input.checked });
  });

  data.calc = EB_state.result && !EB_state.dirty ? EB_state.result : null;
  // Origem: a do último cálculo (o "Salvar" sempre recalcula antes)
  data.origin = data.calc ? EB_state.values.origin : (window.EB_currentOrigin ? EB_currentOrigin() : 'unknown');
  data.tasksProgress = EB_tasksProgress(data.tasks); // definida em kpis.js
  return data;
};

/**
 * EB_fill(d) — preenche a tela com um projeto salvo e recalcula.
 * Usa "??" (e não "||"), para que um 0 salvo continue sendo 0 —
 * antes, um fator de emissão 0 voltava como o valor padrão.
 * Se o projeto tiver algum valor inválido, os erros aparecem e
 * nenhum resultado é mostrado (nada de número enganoso).
 * Devolve true se o cálculo foi feito.
 */
window.EB_fill = function (d) {
  const asField = (v) => (v === null || v === undefined || Number.isNaN(v) ? '' : String(v));
  $('projectName').value = d.projectName || '';
  $('referenceMonth').value = d.referenceMonth || '';
  ['production', ...CONSUMPTION_FIELDS].forEach((id) => ($(id).value = asField(d[id])));
  // Projetos antigos podem não ter o fator salvo: aí usa o padrão.
  FACTOR_FIELDS.forEach((id) => ($(id).value = asField(id in d ? d[id] : DEFAULT_FACTORS[id])));
  FACTOR_FIELDS.forEach((id) => {
    const m = (d.factorMeta && d.factorMeta[id]) || {};
    $('src_' + id).value = m.source || '';
    $('year_' + id).value = m.year || '';
    $('region_' + id).value = m.region || '';
  });

  const doneById = new Map((d.tasks || []).map((t) => [t.id, t.done]));
  document.querySelectorAll('#taskAccordion input[type="checkbox"]').forEach((chk) => {
    chk.checked = doneById.get(chk.id) || false;
  });

  // Origem salva com o projeto. Exemplo (editado ou não) volta a ser
  // comparado com os valores do exemplo; projetos antigos, sem esse
  // registro, ficam como "Origem não registrada".
  if (window.EB_setOriginBase) {
    EB_setOriginBase(d.origin === 'demo' || d.origin === 'edited-demo' ? 'demo' : d.origin === 'user' ? 'user' : 'unknown');
  }
  if (window.EB_clearRecommendations) EB_clearRecommendations(); // sugestões eram de outro projeto
  const ok = !!EB_runCalculation({ focus: true, context: 'open' });
  if (!ok) resetResults();
  EB_updateKPIs();
  return ok;
};

// EB_clear() / EB_startFresh() (começar do zero) ficam em demo.js
