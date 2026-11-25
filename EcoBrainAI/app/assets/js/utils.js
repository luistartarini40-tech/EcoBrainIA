/* ============================================================
   UTILS.JS — Cálculo de emissões + coleta/preenchimento do form
   ------------------------------------------------------------
   Este é o arquivo mais importante do app: é aqui que a "conta"
   de CO₂e é feita. Ele expõe 3 funções globais (window.EB_*) que
   os outros arquivos (storage.js, tasks.js, main.js) usam:

     EB_collect()  → lê os campos da tela e devolve um objeto com
                      tudo (inclui o resultado do cálculo)
     EB_fill(dado)  → faz o caminho inverso: pega um objeto salvo
                      e preenche os campos da tela com ele
     EB_clear()     → limpa o formulário e reseta as tarefas

   CORRIGIDO: a função EB_fill() tentava preencher um campo
   "#cfgProjectName" que não existe em nenhum lugar do HTML. Isso
   fazia o JavaScript quebrar (erro no console) toda vez que um
   projeto salvo era carregado, e o resto da função parava de
   rodar sem avisar ninguém. A linha foi removida.
   ============================================================ */

// Atalho curto para document.getElementById, usado várias vezes abaixo
const $ = (id) => document.getElementById(id);

// Lê o valor de um campo numérico com segurança: se estiver vazio
// ou não for um número válido, devolve 0 em vez de quebrar a conta.
function number(id) {
  return parseFloat($(id).value || '0') || 0;
}

/**
 * calc() — função principal de cálculo de emissões.
 *
 * 1. Lê consumo (eletricidade, gás, diesel) e os fatores de emissão.
 * 2. Calcula quantos kg de CO₂e cada fonte representa
 *    (quantidade consumida × fator de emissão daquela fonte).
 * 3. Separa em "Escopo 1" (queima direta de combustível: gás + diesel)
 *    e "Escopo 2" (energia elétrica comprada) — essa divisão segue a
 *    classificação usada no GHG Protocol, o padrão internacional de
 *    inventário de emissões.
 * 4. Calcula a intensidade de carbono (kg de CO₂e por unidade produzida).
 * 5. Atualiza a interface (KPIs, barras, tabela do relatório).
 * 6. Devolve um objeto com os números, para quem chamou usar.
 */
function calc() {
  const electricity = number('electricity');
  const gas = number('gas');
  const diesel = number('diesel');
  const fe_e = number('fe_electricity'); // fator de emissão da eletricidade
  const fe_g = number('fe_gas');         // fator de emissão do gás natural
  const fe_d = number('fe_diesel');      // fator de emissão do diesel

  // Emissões por fonte, em kg de CO2 equivalente (kgCO2e)
  const ele_kg = electricity * fe_e;
  const gas_kg = gas * fe_g;
  const diesel_kg = diesel * fe_d;

  const scope2_kg = ele_kg;             // Escopo 2: eletricidade comprada
  const scope1_kg = gas_kg + diesel_kg; // Escopo 1: combustão direta
  const total_kg = scope1_kg + scope2_kg;

  const production = number('production');
  const intensity = production > 0 ? (total_kg / production) : 0;

  // ---- Atualiza os números na tela ----
  $('scope1').textContent = (scope1_kg / 1000).toFixed(2) + ' t';
  $('scope2').textContent = (scope2_kg / 1000).toFixed(2) + ' t';
  $('totalKg').textContent = total_kg.toFixed(2);
  $('kpiTotal').textContent = (total_kg / 1000).toFixed(2) + ' t';
  $('kpiIntensity').textContent = intensity.toFixed(3);

  // ---- Atualiza as barras "Fontes de Emissão" ----
  // A barra mais alta sempre fica 100% cheia; as outras mostram a
  // proporção em relação a ela (não em relação ao total geral).
  const max = Math.max(ele_kg, gas_kg, diesel_kg, 1); // ", 1" evita divisão por zero
  $('barEle').style.width = (ele_kg / max * 100).toFixed(0) + '%';
  $('barGas').style.width = (gas_kg / max * 100).toFixed(0) + '%';
  $('barDiesel').style.width = (diesel_kg / max * 100).toFixed(0) + '%';

  // ---- Atualiza a tabela do relatório (aba "Relatório") ----
  const rows = [
    // EB_tr(pt, en) vem de i18n.js — devolve o texto no idioma atual
    [EB_tr('Eletricidade (kWh)', 'Electricity (kWh)'), electricity, fe_e + ' kg/kWh', ele_kg.toFixed(2)],
    [EB_tr('Gás natural (m³)', 'Natural gas (m³)'), gas, fe_g + ' kg/m³', gas_kg.toFixed(2)],
    ['Diesel (L)', diesel, fe_d + ' kg/L', diesel_kg.toFixed(2)],
  ];
  const body = document.getElementById('reportBody');
  body.innerHTML = rows
    .map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`)
    .join('');
  document.getElementById('reportTotal').textContent = total_kg.toFixed(2);

  return { ele_kg, gas_kg, diesel_kg, scope1_kg, scope2_kg, total_kg, intensity };
}

/**
 * EB_collect(withCalc) — junta TUDO que existe sobre o projeto atual:
 * os campos do formulário + o estado das tarefas (marcadas ou não) +
 * o resultado do cálculo. É o formato usado para salvar no
 * localStorage (storage.js) e para exportar CSV (export.js).
 *
 * O parâmetro "withCalc" existe na assinatura original mas não muda
 * o comportamento da função (ela sempre inclui o cálculo) — mantido
 * para não quebrar quem já chama EB_collect(true) em outros arquivos.
 */
window.EB_collect = function (withCalc = false) {
  const data = {
    projectName: document.getElementById('projectName').value,
    production: parseFloat(document.getElementById('production').value || '0'),
    electricity: parseFloat(document.getElementById('electricity').value || '0'),
    gas: parseFloat(document.getElementById('gas').value || '0'),
    diesel: parseFloat(document.getElementById('diesel').value || '0'),
    fe_electricity: parseFloat(document.getElementById('fe_electricity').value || '0.085'),
    fe_gas: parseFloat(document.getElementById('fe_gas').value || '1.9'),
    fe_diesel: parseFloat(document.getElementById('fe_diesel').value || '2.68'),
    tasks: [],
  };

  // Percorre cada tarefa do checklist (renderizadas por tasks.js) e
  // guarda se ela está marcada como concluída.
  document.querySelectorAll('#taskAccordion .task-item').forEach((it) => {
    const input = it.querySelector('input[type="checkbox"]');
    const title = it.querySelector('label').innerText;
    data.tasks.push({ id: input.id, title, done: input.checked });
  });

  data.calc = calc();
  data.tasksProgress = EB_tasksProgress(data.tasks); // definida em kpis.js
  return data;
};

/**
 * EB_fill(d) — caminho inverso de EB_collect: recebe um objeto de
 * projeto (vindo do localStorage) e preenche os campos da tela com
 * ele, incluindo marcar as tarefas que estavam concluídas.
 */
window.EB_fill = function (d) {
  document.getElementById('projectName').value = d.projectName || '';
  document.getElementById('production').value = d.production || 0;
  document.getElementById('electricity').value = d.electricity || 0;
  document.getElementById('gas').value = d.gas || 0;
  document.getElementById('diesel').value = d.diesel || 0;
  document.getElementById('fe_electricity').value = d.fe_electricity || 0.085;
  document.getElementById('fe_gas').value = d.fe_gas || 1.9;
  document.getElementById('fe_diesel').value = d.fe_diesel || 2.68;

  // Marca/desmarca cada checkbox de tarefa de acordo com o que foi salvo.
  // Usamos um Map (id da tarefa → concluída?) para achar cada checkbox rápido.
  const doneById = new Map((d.tasks || []).map((t) => [t.id, t.done]));
  document.querySelectorAll('#taskAccordion input[type="checkbox"]').forEach((chk) => {
    chk.checked = doneById.get(chk.id) || false;
  });

  calc();
  EB_updateKPIs();       // definida em kpis.js
  EB_renderReportTasks(); // definida em kpis.js
};

/** EB_clear() — limpa o formulário inteiro e desmarca todas as tarefas. */
window.EB_clear = function () {
  document.getElementById('calcForm').reset();
  document.getElementById('projectName').value = '';
  document.querySelectorAll('#taskAccordion input[type="checkbox"]').forEach((c) => (c.checked = false));
  calc();
  EB_updateKPIs();
  EB_renderReportTasks();
};
