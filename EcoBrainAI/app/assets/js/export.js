/* ============================================================
   EXPORT.JS — Exportar relatório em CSV e em PDF
   ------------------------------------------------------------
   CORRIGIDO: a função de exportar CSV já existia no projeto
   original (EB_exportCSV), mas nenhum botão do app.html chamava
   ela — o README prometia exportação, mas não tinha como acionar
   pela interface. Agora os botões #exportCsv e #exportPdf (aba
   "Relatório") estão ligados às funções abaixo.

   A exportação em PDF não usa nenhuma biblioteca: ela chama
   window.print(), que abre a caixa de impressão do navegador,
   onde dá para escolher "Salvar como PDF". As regras de estilo
   que escondem o menu/abas na hora de imprimir estão em
   app/assets/css/painel.css (bloco @media print).
   ============================================================ */
(function () {

  // Transforma uma lista de linhas (arrays) em texto CSV, colocando
  // aspas em cada valor (necessário para valores com vírgula dentro).
  function toCSV(rows) {
    return rows
      .map((r) => r.map((x) => `"${String(x).replaceAll('"', '""')}"`).join(','))
      .join('\n');
  }

  window.EB_exportCSV = function () {
    // Mesma validação do "Calcular": com algum campo inválido, mostra
    // os erros e não exporta. O CSV usa exatamente os valores
    // validados e o resultado que acabaram de aparecer na tela.
    const run = window.EB_runCalculation({ context: 'export' }); // utils.js
    if (!run) return;
    const v = run.values;
    const r = run.result;
    const data = window.EB_collect(); // nome do projeto + tarefas
    const num = (n, d) => n.toFixed(d); // mesmo arredondamento da tela
    const sh = EB_shares(r); // participação no total (null se total = 0)

    // O CSV sai no idioma escolhido (EB_tr vem de i18n.js)
    const t = EB_tr;
    const rows = [
      [t('Campo', 'Field'), t('Valor', 'Value')],
      [t('Projeto', 'Project'), EB_projectText()],
      [t('Mês de referência', 'Reference month'), EB_monthText(v.referenceMonth)],
      [t('Origem dos dados', 'Data origin'), EB_originText(v.origin)],
      [t('Observação', 'Note'), EB_reportNote(v)],
      [t('Produção (unid/mês)', 'Production (units/month)'), v.production === null ? t('Não informada', 'Not provided') : v.production],
      [t('Eletricidade (kWh)', 'Electricity (kWh)'), v.electricity],
      [t('Gás Natural (m3)', 'Natural Gas (m3)'), v.gas],
      ['Diesel (L)', v.diesel],
      [t('FE Eletricidade (kgCO2e/kWh)', 'EF Electricity (kgCO2e/kWh)'), v.fe_electricity],
      [t('FE Gás (kgCO2e/m3)', 'EF Gas (kgCO2e/m3)'), v.fe_gas],
      [t('FE Diesel (kgCO2e/L)', 'EF Diesel (kgCO2e/L)'), v.fe_diesel],
      // Origem de cada fator (fonte/ano/região ou "valor ilustrativo")
      [t('Origem FE eletricidade', 'EF electricity reference'), EB_factorInfo('fe_electricity', v.fe_electricity, v.meta.fe_electricity)],
      [t('Origem FE gás', 'EF gas reference'), EB_factorInfo('fe_gas', v.fe_gas, v.meta.fe_gas)],
      [t('Origem FE diesel', 'EF diesel reference'), EB_factorInfo('fe_diesel', v.fe_diesel, v.meta.fe_diesel)],
      [t('CO2e eletricidade (kg)', 'Electricity CO2e (kg)'), num(r.ele_kg, 2)],
      [t('CO2e gás natural (kg)', 'Natural gas CO2e (kg)'), num(r.gas_kg, 2)],
      [t('CO2e diesel (kg)', 'Diesel CO2e (kg)'), num(r.diesel_kg, 2)],
      [t('CO2e total (kg)', 'Total CO2e (kg)'), num(r.total_kg, 2)],
      [t('Participação eletricidade (%)', 'Electricity share (%)'), sh ? num(sh.ele, 1) : '—'],
      [t('Participação gás natural (%)', 'Natural gas share (%)'), sh ? num(sh.gas, 1) : '—'],
      [t('Participação diesel (%)', 'Diesel share (%)'), sh ? num(sh.diesel, 1) : '—'],
      [t('Escopo 1 (kg)', 'Scope 1 (kg)'), num(r.scope1_kg, 2)],
      [t('Escopo 2 (kg)', 'Scope 2 (kg)'), num(r.scope2_kg, 2)],
      [t('Intensidade (kg/unid)', 'Intensity (kg/unit)'), r.intensity === null ? t('Intensidade indisponível', 'Intensity unavailable') : num(r.intensity, 3)],
      [t('Tarefas concluídas (%)', 'Tasks completed (%)'), data.tasksProgress.overall + '%'],
      ['----', '----'],
      [t('Tarefas', 'Tasks'), 'Status'],
    ];
    data.tasks.forEach((task) => rows.push([task.title, task.done ? t('Concluída', 'Done') : t('Pendente', 'Pending')]));

    const csv = toCSV(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (data.projectName || 'ecobrain') + EB_tr('_relatorio.csv', '_report.csv');
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url); // libera memória depois do download
  };

  window.EB_exportPDF = function () {
    // Valida e recalcula antes de imprimir: o PDF mostra exatamente
    // os valores validados (e nada é impresso se houver erro).
    const run = window.EB_runCalculation({ context: 'export' });
    if (!run) return;
    window.EB_updateKPIs(); // resumo de tarefas do relatório em dia
    // O título da página vira o nome sugerido do arquivo PDF
    const original = document.title;
    document.title = ['EcoBrain.AI', EB_tr('Relatório', 'Report'), EB_projectText(), EB_monthText(run.values.referenceMonth)].join(' — ');
    window.addEventListener('afterprint', () => (document.title = original), { once: true });
    window.print();
  };

  // Liga os botões da aba "Relatório" às funções acima.
  const csvBtn = document.getElementById('exportCsv');
  const pdfBtn = document.getElementById('exportPdf');
  if (csvBtn) csvBtn.addEventListener('click', window.EB_exportCSV);
  if (pdfBtn) pdfBtn.addEventListener('click', window.EB_exportPDF);

})();
