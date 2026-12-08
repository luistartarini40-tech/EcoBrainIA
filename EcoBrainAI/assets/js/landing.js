/* ============================================================
   LANDING.JS — Comportamentos da página inicial
   ------------------------------------------------------------
   1. Menu mobile (abrir/fechar, Esc, clique fora)
   2. Borda do cabeçalho ao rolar
   3. Animação de entrada das seções
   4. Canal de contato (CONTACT) e botões "Conversar sobre um piloto"
   5. Formulário de piloto (validação + envio, ou modo de teste)
   6. Ano atual no rodapé

   Depende de i18n.js (função EB_tr) para as mensagens em PT/EN.
   ============================================================ */
(function () {
  'use strict';

  const t = (pt, en) => (window.EB_tr ? window.EB_tr(pt, en) : pt);

  /* ---------- Canal de contato ----------
     HOJE NÃO HÁ NENHUM CANAL DE CONTATO VERIFICADO. Por isso os dois
     campos abaixo estão vazios, e a página:
       - esconde os botões "Conversar sobre um piloto";
       - mostra o formulário como "Formulário de teste", avisando ANTES
         de a pessoa digitar que nada é enviado nem salvo.

     Para ativar, preencha UM dos dois com um canal que funcione e que
     alguém da equipe acompanhe:
       formEndpoint: endereço de um serviço de formulários (ex.: criar
                     um formulário gratuito no Formspree e colar aqui
                     algo como 'https://formspree.io/f/xxxxxxx');
       email:        e-mail da equipe (o botão abre o app de e-mail da
                     pessoa com a mensagem pronta).
     Com isso, os botões de piloto aparecem e o formulário passa a enviar
     de verdade. A página só diz que a equipe recebeu a solicitação
     depois que o serviço confirma o envio.
  */
  const CONTACT = { formEndpoint: '', email: '' };
  const HAS_CHANNEL = !!(CONTACT.formEndpoint || CONTACT.email);
  // landing.css usa este atributo para mostrar .needs-channel ou .no-channel
  document.documentElement.dataset.contact = HAS_CHANNEL ? 'on' : 'off';

  /* ---------- 1. Menu mobile ---------- */
  const menuBtn = document.getElementById('menuBtn');
  const menu = document.getElementById('menu');

  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? t('Fechar menu', 'Close menu') : t('Abrir menu', 'Open menu'));
    menu.classList.toggle('is-open', open);
  }

  if (menuBtn && menu) {
    menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
    // Fecha ao escolher um link
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    // Fecha com Esc e devolve o foco ao botão
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
    });
    // Fecha ao clicar fora
    document.addEventListener('click', (e) => {
      if (menu.classList.contains('is-open') && !menu.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
    });
    // Ao voltar para tela grande, garante o menu "normal"
    window.matchMedia('(min-width: 1101px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
  }

  /* ---------- 2. Cabeçalho ao rolar ---------- */
  const header = document.querySelector('.header');
  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 3. Animação de entrada ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el, i) => {
      // pequeno atraso em cascata para itens lado a lado
      el.style.transitionDelay = `${Math.min(i % 4, 3) * 70}ms`;
      io.observe(el);
    });
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- 4. Botões "Conversar sobre um piloto" ---------- */
  // Só existem na tela quando há canal (ver CONTACT). Rolam até o
  // formulário e colocam o cursor no primeiro campo.
  document.querySelectorAll('[data-pilot]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const form = document.getElementById('demoForm');
      if (!form) return;
      e.preventDefault();
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      setTimeout(() => document.getElementById('nome').focus({ preventScroll: true }), reduce ? 0 : 500);
      history.replaceState(null, '', '#contato');
    });
  });

  /* ---------- 5. Formulário de piloto ---------- */
  // Sem canal: modo de teste (valida os campos, mas não envia nem salva).

  const form = document.getElementById('demoForm');
  const statusEl = document.getElementById('formStatus');
  const phone = document.getElementById('telefone');

  // Máscara de telefone brasileiro: (11) 91234-5678 ou (11) 3123-4567
  function formatPhone(value) {
    const d = value.replace(/\D/g, '').slice(0, 11);
    if (d.length <= 2) return d.length ? `(${d}` : '';
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }
  if (phone) phone.addEventListener('input', () => { phone.value = formatPhone(phone.value); });

  const rules = {
    nome: (v) => (v.trim().length >= 3 ? '' : t('Informe seu nome.', 'Please enter your name.')),
    empresa: (v) => (v.trim().length >= 2 ? '' : t('Informe o nome da empresa.', 'Please enter your company name.')),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : t('Informe um e-mail válido.', 'Please enter a valid email.')),
    telefone: (v) => {
      const n = v.replace(/\D/g, '').length;
      return n === 10 || n === 11 ? '' : t('Informe um telefone com DDD.', 'Please enter a phone number with area code.');
    },
  };

  function validateField(input) {
    const msg = rules[input.name] ? rules[input.name](input.value) : '';
    const errEl = document.getElementById(`${input.id}-erro`);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg) input.setAttribute('aria-describedby', errEl.id); else input.removeAttribute('aria-describedby');
    errEl.textContent = msg;
    return !msg;
  }

  function showStatus(msg, isError) {
    statusEl.hidden = false;
    statusEl.textContent = msg;
    statusEl.classList.toggle('is-error', !!isError);
  }

  if (form) {
    const inputs = Array.from(form.querySelectorAll('input'));

    // Valida ao sair do campo, e revalida enquanto digita se já havia erro
    inputs.forEach((input) => {
      input.addEventListener('blur', () => { if (input.value) validateField(input); });
      input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true') validateField(input); });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const results = inputs.map(validateField);
      if (results.includes(false)) {
        inputs[results.indexOf(false)].focus();
        return;
      }

      const data = Object.fromEntries(new FormData(form).entries());
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;

      try {
        if (CONTACT.formEndpoint) {
          const res = await fetch(CONTACT.formEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(data),
          });
          if (!res.ok) throw new Error(res.status);
          // Só aqui (o serviço confirmou o envio) dizemos que foi recebido
          showStatus(t(
            'Obrigado! Recebemos sua mensagem e vamos responder pelo e-mail informado.',
            'Thank you! We received your message and will reply to the email you provided.'
          ));
        } else if (CONTACT.email) {
          // Abre o app de e-mail da pessoa: a mensagem só chega quando ela enviar
          const subject = t('Piloto EcoBrain.AI', 'EcoBrain.AI pilot');
          const body = `${t('Nome', 'Name')}: ${data.nome}\n${t('Empresa', 'Company')}: ${data.empresa}\nE-mail: ${data.email}\n${t('Telefone', 'Phone')}: ${data.telefone}`;
          window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
          showStatus(t(
            `Abrimos seu aplicativo de e-mail com a mensagem pronta para ${CONTACT.email}. Ela só chega à equipe depois que você enviar o e-mail.`,
            `We opened your email app with a message ready for ${CONTACT.email}. It only reaches the team after you send the email.`
          ));
        } else {
          // Modo de teste: nada é enviado nem salvo (o aviso já estava na tela)
          showStatus(t(
            'Teste concluído: os campos foram validados, mas nada foi enviado nem salvo. Ainda não há um canal de contato ativo.',
            'Test complete: the fields were validated, but nothing was sent or saved. There is no active contact channel yet.'
          ));
        }
        form.reset();
        inputs.forEach((i) => i.removeAttribute('aria-invalid'));
      } catch (err) {
        showStatus(t(
          'Não foi possível enviar agora — a mensagem NÃO foi recebida. Tente novamente em instantes.',
          'We could not send it right now — the message was NOT received. Please try again shortly.'
        ), true);
      } finally {
        button.disabled = false;
      }
    });

    // Ao trocar o idioma, refaz as mensagens de erro visíveis
    document.addEventListener('eb:langchange', () => {
      inputs.forEach((i) => { if (i.getAttribute('aria-invalid') === 'true') validateField(i); });
      if (menuBtn) setMenu(menu.classList.contains('is-open'));
    });
  }

  /* ---------- 6. Ano no rodapé ---------- */
  const ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();
})();
