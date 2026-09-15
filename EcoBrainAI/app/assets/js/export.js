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

    const rows = [
      ['Campo', 'Valor'],
      ['Projeto', data.projectName],
      ['Produção (unid/mês)', data.production],
      ['Eletricidade (kWh)', data.electricity],
      ['Gás Natural (m3)', data.gas],
      ['Diesel (L)', data.diesel],
      ['FE Eletricidade (kgCO2e/kWh)', data.fe_electricity],
      ['FE Gás (kgCO2e/m3)', data.fe_gas],
      ['FE Diesel (kgCO2e/L)', data.fe_diesel],
      ['CO2e total (kg)', data.calc.total_kg],
      ['Escopo 1 (kg)', data.calc.scope1_kg],
      ['Escopo 2 (kg)', data.calc.scope2_kg],
      ['Intensidade (kg/unid)', data.calc.intensity],
      ['Tarefas concluídas (%)', data.tasksProgress.overall + '%'],
      ['----', '----'],
      ['Tarefas', 'Status'],
    ];
    data.tasks.forEach((t) => rows.push([t.title, t.done ? 'Concluída' : 'Pendente']));

    const csv = toCSV(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (data.projectName || 'ecobrain') + '_relatorio.csv';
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
