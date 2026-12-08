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

// Fatores padrão do protótipo — ILUSTRATIVOS, sem fonte oficial.
const DEFAULT_FACTORS = { fe_electricity: 0.085, fe_gas: 1.9, fe_diesel: 2.68 };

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

function fieldLabel(id) {
  const labels = {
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
  return { ok: errors.length === 0, values, errors };
}
window.EB_validateInputs = validateInputs;

/* ---------- Mensagens de erro na tela ---------- */

let shownErrors = [];   // erros visíveis agora (refeitos ao trocar o idioma)
let shownContext = 'calc';

function clearErrors() {
  NUMBER_FIELDS.forEach((id) => {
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
  if (details && errors.some((e) => FACTOR_FIELDS.includes(e.id))) details.open = true;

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

/** Barras "Fontes de Emissão" (Dashboard). */
function renderSources(r) {
  // A barra mais alta sempre fica 100% cheia; as outras mostram a
  // proporção em relação a ela (não em relação ao total geral).
  const max = Math.max(r ? r.ele_kg : 0, r ? r.gas_kg : 0, r ? r.diesel_kg : 0, 1);
  const width = (kg) => (r ? (kg / max * 100).toFixed(0) : 0) + '%';
  $('barEle').style.width = width(r && r.ele_kg);
  $('barGas').style.width = width(r && r.gas_kg);
  $('barDiesel').style.width = width(r && r.diesel_kg);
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
    [EB_tr('Eletricidade (kWh)', 'Electricity (kWh)'), v.electricity, v.fe_electricity, 'kg/kWh', r.ele_kg],
    [EB_tr('Gás natural (m³)', 'Natural gas (m³)'), v.gas, v.fe_gas, 'kg/m³', r.gas_kg],
    ['Diesel (L)', v.diesel, v.fe_diesel, 'kg/L', r.diesel_kg],
  ];
  body.innerHTML = rows
    .map(([name, qty, fe, unit, kg]) =>
      `<tr><td>${name}</td><td>${fmt(qty, 0, 2)}</td><td>${fmt(fe, 0, 4)} ${unit}</td><td>${fmt(kg, 2)}</td></tr>`)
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

  renderSources(r);
  renderReportTable(v, r);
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
