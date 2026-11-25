/* ============================================================
   VALIDAR.JS — Menu mobile + validação do formulário de contato
   ------------------------------------------------------------
   Duas responsabilidades independentes no mesmo arquivo:
   1) Abrir/fechar o menu de navegação em telas pequenas.
   2) Validar e "enviar" (simular envio) o formulário da página
      de Contato — como o projeto não tem servidor, a mensagem
      é apenas guardada no localStorage do navegador.
   As mensagens de erro/sucesso usam EB_tr() (i18n.js) para
   aparecer no idioma escolhido (português ou inglês).
   ============================================================ */
(function () {

  // ---- PARTE 1: MENU MOBILE (botão ☰) -------------------------
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('primaryNav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('show');
      toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  // ---- PARTE 2: VALIDAÇÃO DO FORMULÁRIO DE CONTATO -------------
  const form = document.getElementById('contatoForm');
  const feedback = document.getElementById('formFeedback');
  if (!form) return; // esta página não tem o formulário — encerra aqui

  form.addEventListener('submit', (event) => {
    event.preventDefault(); // impede o recarregamento da página

    const data = Object.fromEntries(new FormData(form));
    const errors = [];

    if (!data.nome || data.nome.trim().length < 2) {
      errors.push(EB_tr('Nome muito curto.', 'Name is too short.'));
    }
    if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errors.push(EB_tr('E-mail inválido.', 'Invalid email.'));
    }
    if (!data.mensagem || data.mensagem.trim().length < 10) {
      errors.push(EB_tr('Mensagem muito curta.', 'Message is too short.'));
    }

    if (errors.length) {
      feedback.textContent = errors.join(' ');
      feedback.classList.remove('ok');
      feedback.classList.add('error');
      form.querySelector('[name="nome"]').focus();
      return;
    }

    // Sem back-end: guarda a lista de contatos no navegador mesmo.
    // Isso é só para fins de demonstração do TCC — para produção
    // real, isso precisaria ir para um servidor/banco de dados.
    const list = JSON.parse(localStorage.getItem('eb_contatos') || '[]');
    list.push({ ...data, ts: new Date().toISOString() });
    localStorage.setItem('eb_contatos', JSON.stringify(list));

    feedback.textContent = EB_tr(
      'Mensagem registrada localmente! (simulação — sem back-end)',
      'Message saved locally! (simulation — no back-end)'
    );
    feedback.classList.remove('error');
    feedback.classList.add('ok');
    form.reset();
  });

})();
