// =======================
// Ebenezer - app.js
// =======================

document.addEventListener('DOMContentLoaded', () => {
  // ---------- Seletores principais ----------
  const menuBtn     = document.getElementById('menuBtn');
  const mainNav     = document.getElementById('mainNav');
  const navOverlay  = document.getElementById('navOverlay');
  const cartCounter = document.getElementById('cartCounter');

  // ---------- Menu responsivo ----------
  function openMenu() {
    if (!mainNav || !navOverlay || !menuBtn) return;
    mainNav.classList.add('show-menu');
    navOverlay.classList.add('active');
    navOverlay.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
  }

  function closeMenu() {
    if (!mainNav || !navOverlay || !menuBtn) return;
    mainNav.classList.remove('show-menu');
    navOverlay.classList.remove('active');
    menuBtn.setAttribute('aria-expanded', 'false');
    setTimeout(() => {
      navOverlay.hidden = !navOverlay.classList.contains('active');
    }, 300);
  }

  function toggleMenu() {
    if (!mainNav) return;
    const isOpen = mainNav.classList.contains('show-menu');
    if (isOpen) closeMenu(); else openMenu();
  }

  menuBtn?.addEventListener('click', toggleMenu);
  navOverlay?.addEventListener('click', closeMenu);

  // Fecha o menu ao clicar em QUALQUER link ou botão dentro do nav (mobile)
  if (mainNav) {
    mainNav.addEventListener('click', (ev) => {
      const target = ev.target.closest('a, button');
      if (!target) return;
      // Fecha só em telas pequenas
      if (window.matchMedia('(max-width: 800px)').matches) closeMenu();
    });
  }

  // Fecha com tecla ESC
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mainNav?.classList.contains('show-menu')) {
      closeMenu();
    }
  });

  // ---------- Abas (Tabs) ----------
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabs = {
    profile : document.getElementById('tab-profile'),
    security: document.getElementById('tab-security'),
    billing : document.getElementById('tab-billing'),
  };

  function setActiveTab(tabName, { persist = true } = {}) {
    // Oculta todas
    Object.values(tabs).forEach(sec => { if (sec) sec.style.display = 'none'; });

    // Atualiza estado visual/ARIA dos botões
    tabButtons.forEach(btn => {
      const isActive = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });

    // Mostra a selecionada
    const section = tabs[tabName];
    if (section) section.style.display = '';

    // Persiste e atualiza hash
    if (persist) {
      localStorage.setItem('accountActiveTab', tabName);
      const newHash = `#tab=${encodeURIComponent(tabName)}`;
      if (location.hash !== newHash) history.replaceState(null, '', newHash);
    }
  }

  // Clique nas abas
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
  });

  // Gatilho genérico: QUALQUER botão/link do site com data-go-tab="security|billing|profile"
  document.body.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-go-tab]');
    if (!el) return;
    const tab = String(el.getAttribute('data-go-tab') || '').trim();
    if (tab && Object.prototype.hasOwnProperty.call(tabs, tab)) {
      // Se estiver em outra página, navega para conta.html com hash
      const onAccountPage =
        !!document.getElementById('tab-profile') ||
        !!document.getElementById('tab-security') ||
        !!document.getElementById('tab-billing');

      if (onAccountPage) {
        setActiveTab(tab);
      } else {
        // Troque "conta.html" se seu arquivo tiver outro nome/caminho
        window.location.href = `conta.html#tab=${encodeURIComponent(tab)}`;
      }
    }
  });

  // Ao carregar, tenta usar hash (#tab=security) -> localStorage -> padrão 'profile'
  (function initActiveTabOnLoad() {
    const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
    const hashTab = hash.get('tab');
    const saved = localStorage.getItem('accountActiveTab');
    const candidate = hashTab || saved || 'profile';
    const valid = Object.prototype.hasOwnProperty.call(tabs, candidate) ? candidate : 'profile';
    setActiveTab(valid, { persist: false });
  })();

  // Ouve mudanças no hash (ex.: usuário cola #tab=billing)
  window.addEventListener('hashchange', () => {
    const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
    const hashTab = hash.get('tab');
    if (hashTab && Object.prototype.hasOwnProperty.call(tabs, hashTab)) {
      setActiveTab(hashTab);
    }
  });

  // ---------- Botões "Salvar" / "Cancelar" das seções ----------
  // Você pode personalizar aqui o que deve acontecer
  document.querySelectorAll('#tab-profile .btn, #tab-security .btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const isOutline = e.currentTarget.classList.contains('btn-outline');
      if (isOutline) {
        // Cancelar: reseta os inputs do card atual
        const card = e.currentTarget.closest('.card');
        if (!card) return;
        card.querySelectorAll('input, textarea, select').forEach(field => {
          if (field.type === 'password' || field.tagName === 'TEXTAREA') field.value = '';
          if (field.type === 'text' || field.type === 'email') field.value = '';
          if (field.tagName === 'SELECT') field.selectedIndex = 0;
        });
      } else {
        // Salvar/Atualizar: só demonstração (troque por sua lógica de API)
        console.log('Salvar/Atualizar clicado em:', e.currentTarget.closest('.card')?.id || '(sem id)');
        showToast('Alterações salvas com sucesso!');
      }
    });
  });

  // ---------- Carrinho ----------
  (function initCartCounter() {
    try {
      const count = parseInt(localStorage.getItem('cartCount') || '0', 10);
      if (!isNaN(count) && cartCounter) {
        cartCounter.textContent = String(count);
      }
    } catch {
      // Se o localStorage falhar, mantém 0
    }
  })();

  // Exponho helpers opcionais no window, caso queira usar em outras páginas
  window.addToCart = function addToCart(qtd = 1) {
    try {
      const current = parseInt(localStorage.getItem('cartCount') || '0', 10) || 0;
      const next = current + qtd;
      localStorage.setItem('cartCount', String(next));
      if (cartCounter) cartCounter.textContent = String(next);
      showToast('Item adicionado ao carrinho');
    } catch {
      // silencioso
    }
  };

  // ---------- Acessibilidade: foco ao fechar menu ----------
  document.addEventListener('focusin', (e) => {
    if (!mainNav?.classList.contains('show-menu')) return;
    if (!mainNav.contains(e.target)) {
      const firstLink = mainNav.querySelector('a, button, [tabindex]:not([tabindex="-1"])');
      firstLink?.focus();
    }
  });

  // ---------- Toast simples (sem CSS extra) ----------
  function showToast(msg = '') {
    if (!msg) return;
    const t = document.createElement('div');
    t.textContent = msg;
    Object.assign(t.style, {
      position: 'fixed',
      left: '50%',
      bottom: '24px',
      transform: 'translateX(-50%)',
      padding: '10px 14px',
      background: 'rgba(0,0,0,.85)',
      color: '#fff',
      borderRadius: '10px',
      fontSize: '14px',
      zIndex: 9999,
      boxShadow: '0 6px 18px rgba(0,0,0,.25)',
      maxWidth: '90vw',
      textAlign: 'center'
    });
    document.body.appendChild(t);
    setTimeout(() => {
      t.style.transition = 'opacity .25s ease';
      t.style.opacity = '0';
      setTimeout(() => t.remove(), 250);
    }, 1300);
  }
});
