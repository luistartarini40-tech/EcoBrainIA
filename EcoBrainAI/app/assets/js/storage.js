/* ============================================================
   STORAGE.JS — Salvar / carregar / excluir projetos
   ------------------------------------------------------------
   Persistência 100% no navegador (localStorage), sem servidor.
   Isso é adequado para o protótipo do TCC, mas tem limitações
   importantes para virar produto de verdade (ver README):
     - os dados ficam só naquele navegador/computador específico;
     - limpar o cache do navegador apaga tudo;
     - não dá para colaborar entre pessoas/dispositivos diferentes.

   Tudo fica guardado sob UMA chave só do localStorage, "eb_store",
   como um objeto { "nome do projeto": {dados do projeto} }.

   Também cuida do estado do <select> de projetos no cabeçalho:
   quando não há nenhum projeto salvo, ele fica DESABILITADO com
   uma opção "Nenhum projeto salvo" (em vez de aparecer como uma
   caixinha vazia sem explicação), e o botão de excluir (🗑️) só
   fica clicável quando um projeto de verdade está selecionado.
   ============================================================ */
(function () {
  const listEl = document.getElementById('projectsList');
  const deleteBtn = document.getElementById('deleteProject');

  // Lê o "banco" inteiro do localStorage (ou um objeto vazio se
  // ainda não existir nada salvo).
  function readStore() {
    return JSON.parse(localStorage.getItem('eb_store') || '{}');
  }

  // Reconstrói as opções do <select> a partir do que está salvo, e
  // ajusta se ele (e o botão excluir) devem estar habilitados.
  function loadNames() {
    const names = Object.keys(readStore()).sort();

    if (names.length === 0) {
      listEl.innerHTML = `<option value="" selected>${EB_tr('Nenhum projeto salvo', 'No saved projects')}</option>`;
      listEl.disabled = true;
    } else {
      const placeholder = `<option value="">${EB_tr('Selecione um projeto…', 'Select a project…')}</option>`;
      const options = names.map((n) => `<option value="${n}">${n}</option>`).join('');
      listEl.innerHTML = placeholder + options;
      listEl.disabled = false;
    }
    syncDeleteButton();
  }

  // O botão de excluir só faz sentido (e só fica "clicável") quando
  // existe um projeto de verdade selecionado no <select>.
  function syncDeleteButton() {
    deleteBtn.disabled = !listEl.value;
  }

  function saveCurrent() {
    const name = document.getElementById('projectName').value.trim();
    if (!name) {
      alert(EB_tr('Informe um nome de projeto.', 'Please enter a project name.'));
      return;
    }
    // Mesma validação do "Calcular": não salva um projeto com valores
    // inválidos (os erros aparecem na aba Dados).
    if (!window.EB_runCalculation({ context: 'save' })) return;
    const data = window.EB_collect(); // campos + tarefas + cálculo validado (utils.js)
    const store = readStore();
    store[name] = data;
    localStorage.setItem('eb_store', JSON.stringify(store));
    loadNames();
    listEl.value = name;
    syncDeleteButton();
    alert(EB_tr('Projeto salvo localmente.', 'Project saved locally.'));
    window.EB_updateKPIs(); // kpis.js
  }

  function loadSelected() {
    syncDeleteButton();
    const name = listEl.value;
    const data = readStore()[name];
    if (!data) return; // placeholder "Selecione um projeto…" selecionado
    // utils.js — preenche a tela e recalcula; se algum valor salvo for
    // inválido, mostra os erros em vez de um resultado enganoso.
    window.EB_fill(data);
  }

  function removeSelected() {
    const name = listEl.value;
    if (!name) return;
    const store = readStore();
    delete store[name];
    localStorage.setItem('eb_store', JSON.stringify(store));
    loadNames();
    alert(EB_tr('Projeto excluído.', 'Project deleted.'));
    window.EB_clear();
    window.EB_updateKPIs();
  }

  document.getElementById('saveProject').addEventListener('click', saveCurrent);
  document.getElementById('newProject').addEventListener('click', () => {
    window.EB_clear();
    window.EB_updateKPIs();
    // Leva direto para a aba "Dados", que é onde a pessoa realmente
    // começa a preencher um projeto novo (ui.js) — sem isso, "Novo"
    // limpava os dados mas deixava a pessoa numa aba sem nada pra
    // fazer, como o Dashboard ou o Relatório.
    if (window.EB_showTab) window.EB_showTab('dados');
  });
  deleteBtn.addEventListener('click', removeSelected);
  listEl.addEventListener('change', loadSelected);

  loadNames(); // popula o <select> assim que a página carrega

  // Ao trocar o idioma (i18n.js), refaz as opções do <select>
  // mantendo o projeto que estava selecionado.
  document.addEventListener('eb:langchange', () => {
    const selected = listEl.value;
    loadNames();
    listEl.value = selected;
    syncDeleteButton();
  });
})();
