// =======================
// Ebenezer - app.js
// =======================
document.addEventListener('DOMContentLoaded', () => {
  // =========================================================
  // Helpers
  // =========================================================
  function slugify(txt){
    return String(txt).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g,'') // remove acentos
      .replace(/[^a-z0-9]+/g,'-')                      // troca seqs por hífen
      .replace(/(^-|-$)/g,'');                         // tira hífens nas pontas
  }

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

  // =========================================================
  // Seletores principais (com seu design)
  // =========================================================
  const menuBtn     = document.getElementById('menuBtn');
  const mainNav     = document.getElementById('mainNav');
  const navOverlay  = document.getElementById('navOverlay');
  const cartCounter = document.getElementById('cartCounter');

  // =========================================================
  // Menu responsivo (drawer)
  // =========================================================
  function openMenu() {
    if (!mainNav || !navOverlay || !menuBtn) return;
    mainNav.classList.add('show-menu');
    navOverlay.classList.add('active');
    navOverlay.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu() {
    if (!mainNav || !navOverlay || !menuBtn) return;
    mainNav.classList.remove('show-menu');
    navOverlay.classList.remove('active');
    menuBtn.setAttribute('aria-expanded', 'false');
    setTimeout(() => { navOverlay.hidden = !navOverlay.classList.contains('active'); }, 300);
    document.body.style.overflow = '';
  }
  function toggleMenu() {
    if (!mainNav) return;
    const isOpen = mainNav.classList.contains('show-menu');
    isOpen ? closeMenu() : openMenu();
  }

  menuBtn?.addEventListener('click', toggleMenu);
  navOverlay?.addEventListener('click', closeMenu);

  // Fecha drawer ao clicar em link/botão (mobile)
  if (mainNav) {
    mainNav.addEventListener('click', (ev) => {
      const target = ev.target.closest('a, button');
      if (!target) return;
      if (window.matchMedia('(max-width: 800px)').matches) closeMenu();
    });
  }

  // ESC fecha
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mainNav?.classList.contains('show-menu')) closeMenu();
  });

  // Acessibilidade: mantém foco dentro do menu
  document.addEventListener('focusin', (e) => {
    if (!mainNav?.classList.contains('show-menu')) return;
    if (!mainNav.contains(e.target)) {
      const firstLink = mainNav.querySelector('a, button, [tabindex]:not([tabindex="-1"])');
      firstLink?.focus();
    }
  });

  // =========================================================
  // Abas (somente se a página tiver as seções de conta)
  // =========================================================
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabs = {
    profile : document.getElementById('tab-profile'),
    security: document.getElementById('tab-security'),
    billing : document.getElementById('tab-billing'),
  };

  function setActiveTab(tabName, { persist = true } = {}) {
    if (!tabs.profile && !tabs.security && !tabs.billing) return; // não está na conta.html
    Object.values(tabs).forEach(sec => { if (sec) sec.style.display = 'none'; });
    tabButtons.forEach(btn => {
      const isActive = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    const section = tabs[tabName];
    if (section) section.style.display = '';
    if (persist) {
      localStorage.setItem('accountActiveTab', tabName);
      const newHash = `#tab=${encodeURIComponent(tabName)}`;
      if (location.hash !== newHash) history.replaceState(null, '', newHash);
    }
  }

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
  });

  // Linkagem cross-page: [data-go-tab="security"] etc.
  document.body.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-go-tab]');
    if (!el) return;
    const tab = String(el.getAttribute('data-go-tab') || '').trim();
    const valid = ['profile','security','billing'];
    if (!valid.includes(tab)) return;
    const onAccountPage =
      !!document.getElementById('tab-profile') ||
      !!document.getElementById('tab-security') ||
      !!document.getElementById('tab-billing');
    if (onAccountPage) {
      setActiveTab(tab);
    } else {
      window.location.href = `conta.html#tab=${encodeURIComponent(tab)}`;
    }
  });

  // Inicializa abas ao carregar (conta.html)
  (function initActiveTabOnLoad() {
    if (!tabs.profile && !tabs.security && !tabs.billing) return;
    const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
    const hashTab = hash.get('tab');
    const saved = localStorage.getItem('accountActiveTab');
    const candidate = hashTab || saved || 'profile';
    const valid = Object.prototype.hasOwnProperty.call(tabs, candidate) ? candidate : 'profile';
    setActiveTab(valid, { persist: false });
  })();

  window.addEventListener('hashchange', () => {
    const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
    const hashTab = hash.get('tab');
    if (hashTab && Object.prototype.hasOwnProperty.call(tabs, hashTab)) setActiveTab(hashTab);
  });

  // =========================================================
  // Carrinho (compatível com seu design: conta + loja)
  // =========================================================
  // Usa 'cart' (array) se existir; senão, cai no 'cartCount' (número)
  function getCartFromStorage(){
    try { return JSON.parse(localStorage.getItem('cart') || '[]'); }
    catch { return []; }
  }
  function setCartInStorage(arr){
    try { localStorage.setItem('cart', JSON.stringify(arr)); } catch {}
  }
  function updateCartCounter(){
    // prioridade: array 'cart'
    const cartArr = getCartFromStorage();
    if (Array.isArray(cartArr) && cartArr.length >= 0) {
      if (cartCounter) cartCounter.textContent = String(cartArr.length);
      return;
    }
    // fallback: chave numérica 'cartCount'
    try {
      const count = parseInt(localStorage.getItem('cartCount') || '0', 10);
      if (!isNaN(count) && cartCounter) cartCounter.textContent = String(count);
    } catch {}
  }
  updateCartCounter();

  // API global p/ adicionar item (compatível com versões antigas)
  window.addToCart = function addToCart(qtd = 1, item = null) {
    const cartArr = getCartFromStorage();
    if (item && typeof item === 'object') {
      cartArr.push(item);
      setCartInStorage(cartArr);
      updateCartCounter();
      showToast('Item adicionado ao carrinho');
      return;
    }
    // fallback: apenas incrementa contador antigo
    try {
      const current = parseInt(localStorage.getItem('cartCount') || '0', 10) || 0;
      const next = current + qtd;
      localStorage.setItem('cartCount', String(next));
      updateCartCounter();
      showToast('Item adicionado ao carrinho');
    } catch {}
  };

  // =========================================================
  // Loja: estoque, vendas, render dos cards, pesquisa, WhatsApp
  // (Só ativa se a página tiver o container de produtos)
  // =========================================================
  const productContainer = document.getElementById('productContainer');
  let   estoque = [];
  let   vendas  = [];

  function atualizarTabelas(){
    const tbodyEstoque = document.querySelector("#tabelaEstoque tbody");
    const tbodyVendas  = document.querySelector("#tabelaVendas tbody");
    const totaisDiv    = document.getElementById("totais");
    if (tbodyEstoque) tbodyEstoque.innerHTML = "";
    if (tbodyVendas)  tbodyVendas.innerHTML  = "";

    let totalEstoque=0, totalVendas=0;

    estoque.forEach((p,i)=>{
      totalEstoque += p.quantidade * p.preco;
      if(tbodyEstoque){
        tbodyEstoque.innerHTML += `
          <tr>
            <td>${p.nome}</td>
            <td>${p.quantidade}</td>
            <td>R$${p.preco.toFixed(2)}</td>
            <td>
              <button onclick="venderProduto(${i})">Vender</button>
              <button onclick="removerProduto(${i})">Remover</button>
            </td>
          </tr>`;
      }
    });

    vendas.forEach(p=>{
      totalVendas += p.quantidade * p.preco;
      if(tbodyVendas){
        tbodyVendas.innerHTML += `
          <tr>
            <td>${p.nome}</td>
            <td>${p.quantidade}</td>
            <td>R$${p.preco.toFixed(2)}</td>
          </tr>`;
      }
    });

    if (totaisDiv) {
      totaisDiv.innerHTML = `💰 Total Estoque: R$${totalEstoque.toFixed(2)} | 🛒 Total Vendas: R$${totalVendas.toFixed(2)}`;
    }

    renderProducts();
  }

  function renderProducts(){
    if(!productContainer) return;
    productContainer.innerHTML = "";

    estoque.forEach((p, i) => {
      if (p.quantidade > 0) {
        const div = document.createElement('div');
        div.classList.add('product');
        div.dataset.index = i;
        div.dataset.name  = p.nome;
        div.dataset.price = p.preco;

        const productId = p.sku || `sku-${slugify(p.nome)}`;

        div.innerHTML = `
          <img src="${p.img}" alt="${p.nome}">
          <p class="product-name">${p.nome}</p>

          <div class="rate" data-product-id="${productId}">
            <button class="star" data-star="1" aria-label="1 estrela">☆</button>
            <button class="star" data-star="2" aria-label="2 estrelas">☆</button>
            <button class="star" data-star="3" aria-label="3 estrelas">☆</button>
            <button class="star" data-star="4" aria-label="4 estrelas">☆</button>
            <button class="star" data-star="5" aria-label="5 estrelas">☆</button>
            <span class="rating-meta" aria-live="polite" style="margin-left:8px;font-size:.95rem;color:#555">—</span>
          </div>

          <p class="product-price">R$${p.preco.toFixed(2)}</p>
          <button class="add-to-cart">Adicionar ao carrinho</button>
        `;

        productContainer.appendChild(div);
      }
    });

    addCartListeners();
    initRatingsIn(productContainer); // liga as estrelinhas nos cards criados
  }

  function addCartListeners(){
    document.querySelectorAll('.add-to-cart').forEach(btn=>{
      btn.addEventListener('click', e=>{
        const prodDiv = e.target.closest('.product');
        const index   = prodDiv.dataset.index;
        const prod    = estoque[index];
        // adiciona ao carrinho moderno (array)
        const item = { name: prod.nome, price: prod.preco, image: prod.img, sku: prod.sku || slugify(prod.nome) };
        const cartArr = getCartFromStorage();
        cartArr.push(item);
        setCartInStorage(cartArr);
        updateCartCounter();
        alert(`${prod.nome} adicionado ao carrinho!`);
      });
    });
  }

  // Modal de controle (se existir na página)
  const modal          = document.getElementById('modalControle');
  const abrirControle  = document.getElementById('abrirControle');
  const fecharControle = document.getElementById('fecharControle');

  if(abrirControle && modal) abrirControle.onclick = () => modal.style.display = 'block';
  if(fecharControle && modal) fecharControle.onclick = () => modal.style.display = 'none';
  window.addEventListener('click', e => { if (e.target === modal) modal.style.display = 'none'; });

  // Ações do estoque
  function adicionarProduto(){
    const nome        = (document.getElementById("nomeProduto")?.value || "").trim();
    const img         = (document.getElementById("imgProduto")?.value || "").trim() || "images/default.png";
    const quantidade  = parseInt(document.getElementById("quantidadeProduto")?.value);
    const preco       = parseFloat(document.getElementById("precoProduto")?.value);
    if(!nome || isNaN(quantidade) || isNaN(preco)){ alert("Preencha corretamente!"); return; }
    const sku         = 'sku-' + slugify(nome); // SKU automático
    estoque.push({ sku, nome, img, quantidade, preco });
    atualizarTabelas();
    ["nomeProduto","imgProduto","quantidadeProduto","precoProduto"].forEach(id=>{
      const el=document.getElementById(id); if(el) el.value="";
    });
  }
  function venderProduto(i){
    if(estoque[i] && estoque[i].quantidade > 0){
      vendas.push({ nome: estoque[i].nome, quantidade: 1, preco: estoque[i].preco });
      estoque[i].quantidade -= 1;
      if(estoque[i].quantidade === 0) estoque.splice(i, 1);
      atualizarTabelas();
    }
  }
  function removerProduto(i){ estoque.splice(i,1); atualizarTabelas(); }
  window.adicionarProduto = adicionarProduto;
  window.venderProduto    = venderProduto;
  window.removerProduto   = removerProduto;

  // Pesquisa por nome (se campo existir)
  const searchInput = document.getElementById('searchInput');
  if(searchInput){
    searchInput.addEventListener('input', e=>{
      const termo = e.target.value.toLowerCase();
      document.querySelectorAll('.product').forEach(prod=>{
        const nome = (prod.dataset.name || "").toLowerCase();
        prod.style.display = nome.includes(termo) ? 'flex' : 'none';
      });
    });
  }

  // WhatsApp (se botão existir)
  const whatsappBtn = document.getElementById('whatsappBtn');
  if(whatsappBtn){
    whatsappBtn.addEventListener('click', ()=>{
      const cartArr = getCartFromStorage();
      if(cartArr.length === 0){ alert("O carrinho está vazio!"); return; }
      let msg = 'Olá! Gostaria de mais informações sobre:\n';
      cartArr.forEach(item => msg += `- ${item.name} - R$${Number(item.price).toFixed(2)}\n`);
      window.open(`https://wa.me/5511967040951?text=${encodeURIComponent(msg)}`,'_blank');
    });
  }

  // =========================================================
  // RATINGS (estrelinhas) com backend
  // =========================================================
  const RATINGS_API = 'http://localhost:3001/api';

  function paintStars(starBtns, value){
    starBtns.forEach(btn => {
      const v  = Number(btn.dataset.star || btn.dataset.value || btn.textContent.trim());
      const on = v <= value;
      btn.classList.toggle('active', on);
      btn.textContent = on ? '★' : '☆';
    });
  }

  async function fetchProductRating(productId){
    const res = await fetch(`${RATINGS_API}/ratings/${encodeURIComponent(productId)}`);
    if(!res.ok) throw new Error('Falha ao buscar rating');
    return res.json(); // { average, count, lastUserRating }
  }

  async function sendRating(productId, rating){
    const res = await fetch(`${RATINGS_API}/ratings`, {
      method:'POST',
      headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify({ productId, rating })
    });
    if(!res.ok) throw new Error('Falha ao enviar rating');
    return res.json(); // { ok, average, count }
  }

  async function initRatingsIn(container = document){
    const rateBlocks = Array.from(container.querySelectorAll('.rate[data-product-id]'));
    if (rateBlocks.length === 0) return;

    rateBlocks.forEach(async (rateEl) => {
      if (rateEl.dataset.bound === '1') return; // evita bind duplicado
      rateEl.dataset.bound = '1';

      const productId = rateEl.getAttribute('data-product-id');
      const starBtns  = Array.from(rateEl.querySelectorAll('.star,[data-star]'));
      const meta      = rateEl.querySelector('.rating-meta');

      paintStars(starBtns, 0);
      if (meta) meta.textContent = '—';

      try{
        const data  = await fetchProductRating(productId);
        const avg   = data?.average ? Number(data.average) : 0;
        const count = Number(data?.count || 0);
        paintStars(starBtns, Math.round(avg));
        if (meta) meta.textContent = count > 0 ? `Média ${avg} (${count})` : 'Sem avaliações';
        if (data?.lastUserRating){ paintStars(starBtns, Number(data.lastUserRating)); }
      }catch(e){
        if (meta) meta.textContent = '—';
      }

      starBtns.forEach(btn => {
        btn.style.cursor = 'pointer';
        btn.addEventListener('click', async () => {
          const rating = Number(btn.dataset.star || btn.dataset.value || btn.textContent.trim());
          if (!rating || rating < 1 || rating > 5) return;
          try{
            const result = await sendRating(productId, rating);
            paintStars(starBtns, rating);
            if (meta){
              const avg   = result?.average ? Number(result.average) : rating;
              const count = Number(result?.count || 1);
              meta.textContent = `Média ${avg} (${count})`;
            }
          }catch(e){
            showToast('Não foi possível registrar sua avaliação. Tente novamente.');
          }
        });
      });
    });
  }

  // Observa novos nós com .rate[data-product-id]
  const ratingsObserver = new MutationObserver((mutations) => {
    for (const m of mutations){
      for (const node of m.addedNodes){
        if (!(node instanceof HTMLElement)) continue;
        if (node.matches?.('.rate[data-product-id]') || node.querySelector?.('.rate[data-product-id]')){
          initRatingsIn(node);
        }
      }
    }
  });
  ratingsObserver.observe(document.body, { childList:true, subtree:true });

  // =========================================================
  // Inicializações condicionais por página
  // =========================================================

  // Se existir a loja na página, carrega estoque padrão e atualiza tudo
  if (productContainer) {
    estoque = [
      { sku:"sku-combo-gamer-maetion", nome:"Combo Gamer Maetion",  img:"./images/products/product-4.png", quantidade:1, preco:4000 },
      { sku:"sku-gtx-1650-msi",        nome:"Msi GeFore Gtx 1650",  img:"./images/products/product-5.png", quantidade:1, preco:2000 },
      { sku:"sku-dualsense-ps5",       nome:"Duaisense PS5",        img:"./images/products/product-6.png", quantidade:1, preco:3000 },
      { sku:"sku-cadeira-frizzi",      nome:"Cadeira Gamer Frizzi", img:"./images/products/product-7.png", quantidade:1, preco:8000 },
    ];
    atualizarTabelas();      // monta tabelas (se houver) e chama renderProducts()
    initRatingsIn(document); // garante ratings em qualquer bloco já presente
  } else {
    // Mesmo sem loja, ainda inicializa ratings existentes (ex.: em páginas de produto único)
    initRatingsIn(document);
  }
});

