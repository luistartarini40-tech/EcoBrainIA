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
    const data = window.EB_collect(true); // utils.js

    // O CSV sai no idioma escolhido (EB_tr vem de i18n.js)
    const t = EB_tr;
    const rows = [
      [t('Campo', 'Field'), t('Valor', 'Value')],
      [t('Projeto', 'Project'), data.projectName],
      [t('Produção (unid/mês)', 'Production (units/month)'), data.production],
      [t('Eletricidade (kWh)', 'Electricity (kWh)'), data.electricity],
      [t('Gás Natural (m3)', 'Natural Gas (m3)'), data.gas],
      ['Diesel (L)', data.diesel],
      [t('FE Eletricidade (kgCO2e/kWh)', 'EF Electricity (kgCO2e/kWh)'), data.fe_electricity],
      [t('FE Gás (kgCO2e/m3)', 'EF Gas (kgCO2e/m3)'), data.fe_gas],
      [t('FE Diesel (kgCO2e/L)', 'EF Diesel (kgCO2e/L)'), data.fe_diesel],
      [t('CO2e total (kg)', 'Total CO2e (kg)'), data.calc.total_kg],
      [t('Escopo 1 (kg)', 'Scope 1 (kg)'), data.calc.scope1_kg],
      [t('Escopo 2 (kg)', 'Scope 2 (kg)'), data.calc.scope2_kg],
      [t('Intensidade (kg/unid)', 'Intensity (kg/unit)'), data.calc.intensity],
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
    // Garante que os dados na tela estão atualizados antes de imprimir.
    if (window.EB_collect) window.EB_collect(true);
    window.print();
  };

  // Liga os botões da aba "Relatório" às funções acima.
  const csvBtn = document.getElementById('exportCsv');
  const pdfBtn = document.getElementById('exportPdf');
  if (csvBtn) csvBtn.addEventListener('click', window.EB_exportCSV);
  if (pdfBtn) pdfBtn.addEventListener('click', window.EB_exportPDF);

})();
