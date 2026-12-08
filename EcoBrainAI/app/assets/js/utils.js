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
     EB_clear()              → volta o formulário ao estado inicial
     EB_fmt(n, casas)        → formata número no idioma atual
   ============================================================ */

// Atalho curto para document.getElementById
const $ = (id) => document.getElementById(id);

const CONSUMPTION_FIELDS = ['electricity', 'gas', 'diesel'];
const FACTOR_FIELDS = ['fe_electricity', 'fe_gas', 'fe_diesel'];
const NUMBER_FIELDS = ['production', ...CONSUMPTION_FIELDS, ...FACTOR_FIELDS];
// Ano de referência (opcional) de cada fator: year_fe_electricity...
const YEAR_FIELDS = FACTOR_FIELDS.map((id) => 'year_' + id);
const ERROR_FIELDS = [...NUMBER_FIELDS, ...YEAR_FIELDS];

// Fatores padrão do protótipo — ILUSTRATIVOS, sem fonte oficial.
// Não há fonte, ano ou região para eles: por isso aparecem como
// "Valor ilustrativo" até a pessoa informar um fator com origem.
const DEFAULT_FACTORS = { fe_electricity: 0.085, fe_gas: 1.9, fe_diesel: 2.68 };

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

// Algum fator usado no cálculo é o ilustrativo, sem fonte?
const usesIllustrative = (v) =>
  FACTOR_FIELDS.some((id) => v[id] === DEFAULT_FACTORS[id] && !(v.meta[id].source || v.meta[id].year || v.meta[id].region));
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
  if (err.code === 'year') return EB_tr('Use um ano com 4 dígitos, entre 1900 e 2100.', 'Use a 4-digit year between 1900 and 2100.');
  return EB_tr('Digite um número válido.', 'Enter a valid number.');
}

/**
 * EB_validateInputs() — confere todos os campos numéricos.
 * Devolve { ok, values, errors }. "values" só traz números válidos
 * (ou null para a produção vazia) — é exatamente o que o cálculo,
 * a tela e as exportações usam.
 */
function validateInputs() {
  const values = {};
  const errors = [];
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
  const result = compute(check.values);
  EB_state.values = check.values;
  EB_state.result = result;
  EB_state.dirty = false;
  renderResults();
  return { values: check.values, result };
};

/* ---------- Exibição dos resultados ---------- */

const tons = (kg) => fmt(kg / 1000, 2) + ' t';
const intensityText = (r) =>
  r.intensity === null ? EB_tr('Intensidade indisponível', 'Intensity unavailable') : fmt(r.intensity, 3);
window.EB_intensityText = intensityText;

function productionText(v) {
  if (v.production === null) return EB_tr('Não informada', 'Not provided');
  return fmt(v.production, 0, 2) + ' ' + EB_tr('unid.', 'units');
}
window.EB_productionText = productionText;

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
      : `${fmt(r[kgKey], 0, 2)} kg CO₂e · ${pct === null ? '—' : fmt(pct, 1) + '%'}`;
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
    [EB_tr('Eletricidade (kWh)', 'Electricity (kWh)'), v.electricity, 'fe_electricity', 'kg/kWh', r.ele_kg],
    [EB_tr('Gás natural (m³)', 'Natural gas (m³)'), v.gas, 'fe_gas', 'kg/m³', r.gas_kg],
    ['Diesel (L)', v.diesel, 'fe_diesel', 'kg/L', r.diesel_kg],
  ];
  // Fator + origem do fator (fonte/ano/região, ou "ilustrativo")
  body.innerHTML = rows
    .map(([name, qty, feId, unit, kg]) =>
      `<tr><td>${name}</td><td>${fmt(qty, 0, 2)}</td>` +
      `<td>${fmt(v[feId], 0, 4)} ${unit}<small class="factor-src">${esc(factorInfo(feId, v[feId], v.meta[feId]))}</small></td>` +
      `<td>${fmt(kg, 2)}</td></tr>`)
    .join('');
  $('reportTotal').textContent = fmt(r.total_kg, 2);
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
  $('totalKg').textContent = r ? fmt(r.total_kg, 2) : dash;

  $('sumTotal').textContent = r ? fmt(r.total_kg, 2) + ' kg CO₂e' : dash;
  $('sumScope1').textContent = r ? fmt(r.scope1_kg, 2) + ' kg' : dash;
  $('sumScope2').textContent = r ? fmt(r.scope2_kg, 2) + ' kg' : dash;
  $('sumProduction').textContent = r ? productionText(v) : dash;
  $('sumIntensity').textContent = r ? intensityText(r) : dash;

  renderSources(v, r);
  renderReportTable(v, r);
  updateFactorMeta();
  $('staleNotice').hidden = !(r && EB_state.dirty);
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
  const data = { projectName: $('projectName').value.trim(), tasks: [] };
  NUMBER_FIELDS.forEach((id) => (data[id] = num(id)));
  data.factorMeta = readFactorMeta(); // fonte/ano/região de cada fator

  document.querySelectorAll('#taskAccordion .task-item').forEach((it) => {
    const input = it.querySelector('input[type="checkbox"]');
    const title = it.querySelector('label').innerText;
    data.tasks.push({ id: input.id, title, done: input.checked });
  });

  data.calc = EB_state.result && !EB_state.dirty ? EB_state.result : null;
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

  const ok = !!EB_runCalculation({ focus: true, context: 'open' });
  if (!ok) resetResults();
  EB_updateKPIs();
  return ok;
};

/** EB_clear() — volta o formulário ao estado inicial e recalcula. */
window.EB_clear = function () {
  $('calcForm').reset();
  $('projectName').value = '';
  document.querySelectorAll('#taskAccordion input[type="checkbox"]').forEach((c) => (c.checked = false));
  EB_runCalculation({ focus: false });
  EB_updateKPIs();
};
