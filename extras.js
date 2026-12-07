// ============================================
// EXTRAS: Favoritos, Nuevos, Compartir y Ver en todos los agentes
// Se carga despues de script.js y product-overrides.js
// ============================================
(function () {
  'use strict';

  const FAVS_KEY = 'kakosheet_favoritos_v1';
  const NEW_SECTION_COUNT = 10;

  const AGENTS = [
    { id: 'KakoBuy', name: 'KakoBuy', logo: 'images/kakobuylogo.png' },
    { id: 'GoatedBuy', name: 'GoatedBuy', logo: 'images/goatedbuy-logo.svg' },
    { id: 'LitBuy', name: 'LitBuy', logo: 'images/Litbuy_logo.png' },
    { id: 'Hubbuy', name: 'Hubbuy', logo: 'hubbuy-logo.png' },
    { id: 'CssBuy', name: 'CssBuy', logo: 'images/cssbuy%20logo.png' },
    { id: 'OOPBuy', name: 'OOPBuy', logo: 'images/oopbuylogo.png' }
  ];

  const ICONS = {
    heart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    whatsapp: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>',
    copy: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    agents: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>'
  };

  // ---------- Helpers ----------
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function getSelectedAgent() {
    return localStorage.getItem('selectedAgent') || 'GoatedBuy';
  }

  function getBaseUrl(sourceUrl) {
    const src = String(sourceUrl || '').trim();
    if (!src) return '';
    if (typeof window.extractBaseUrlFromAgentLink === 'function') {
      const base = window.extractBaseUrlFromAgentLink(src);
      if (base) return base;
    }
    return src;
  }

  // Clave estable del producto: plataforma + id
  function productKey(sourceUrl) {
    const base = getBaseUrl(sourceUrl);
    let m = base.match(/weidian\.com\/item\.html\?itemID=(\d+)/i);
    if (m) return 'weidian:' + m[1];
    m = base.match(/1688\.com\/offer\/(\d+)/i);
    if (m) return '1688:' + m[1];
    m = base.match(/taobao\.com\/item\.htm\?id=(\d+)/i);
    if (m) return 'taobao:' + m[1];
    return base;
  }

  async function agentLink(sourceUrl, agent) {
    if (typeof window.convertToAgentLink !== 'function') return '';
    try {
      return await window.convertToAgentLink(getBaseUrl(sourceUrl), agent);
    } catch (e) {
      return '';
    }
  }

  let toastTimer = null;
  function toast(message) {
    let el = document.getElementById('kxToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'kxToast';
      el.className = 'kx-toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
      return ok;
    }
  }

  // ---------- Favoritos (guardados en el navegador) ----------
  function loadFavs() {
    try {
      const data = JSON.parse(localStorage.getItem(FAVS_KEY) || '[]');
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function saveFavs(favs) {
    try {
      localStorage.setItem(FAVS_KEY, JSON.stringify(favs));
    } catch (e) { /* storage lleno o bloqueado */ }
    updateFavCounters();
  }

  function isFav(key) {
    return loadFavs().some(f => f.key === key);
  }

  function productFromCard(card) {
    const img = card.querySelector('img.card-img, img');
    let images = [];
    try { images = JSON.parse(img?.getAttribute('data-images') || '[]'); } catch (e) { images = []; }
    return {
      source_url: card.getAttribute('data-base-url') || '',
      nombre: card.querySelector('.card-name')?.textContent.trim() || 'Producto',
      categoria: card.querySelector('.card-cat')?.textContent.trim() || '',
      precio_cny: card.querySelector('[data-price-cny]')?.getAttribute('data-price-cny') || 0,
      calidad: card.getAttribute('data-quality') || '',
      imagen_url: images.length ? images.join(',') : (img?.getAttribute('src') || '')
    };
  }

  function toggleFav(card) {
    const product = productFromCard(card);
    const key = productKey(product.source_url);
    let favs = loadFavs();
    const exists = favs.some(f => f.key === key);
    if (exists) {
      favs = favs.filter(f => f.key !== key);
      toast('Quitado de favoritos');
    } else {
      favs.unshift(Object.assign({ key, addedAt: Date.now() }, product));
      toast('Guardado en favoritos');
    }
    saveFavs(favs);
    syncHearts();
    if (favMode && exists) showFavorites();
    return !exists;
  }

  function syncHearts() {
    const keys = new Set(loadFavs().map(f => f.key));
    document.querySelectorAll('.kx-fav-btn').forEach(btn => {
      const card = btn.closest('.product-card');
      const on = !!card && keys.has(productKey(card.getAttribute('data-base-url')));
      btn.classList.toggle('is-fav', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('aria-label', on ? 'Quitar de favoritos' : 'Guardar en favoritos');
    });
  }

  function updateFavCounters() {
    const count = loadFavs().length;
    document.querySelectorAll('[data-kx-fav-count]').forEach(el => {
      el.textContent = count;
      el.style.display = count ? '' : 'none';
    });
  }

  // ---------- Decorar tarjetas ----------
  function decorateCard(card) {
    if (card.dataset.kxDecorated === '1') return;
    const base = card.getAttribute('data-base-url');
    if (!base) return;
    card.dataset.kxDecorated = '1';

    const imgWrap = card.querySelector('.card-img-wrap');
    if (imgWrap) {
      const heart = document.createElement('button');
      heart.type = 'button';
      heart.className = 'kx-fav-btn';
      heart.innerHTML = ICONS.heart;
      heart.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFav(card);
      });
      imgWrap.appendChild(heart);
    }

    const body = card.querySelector('.card-body');
    if (body) {
      const actions = document.createElement('div');
      actions.className = 'kx-card-actions';
      actions.innerHTML = `
        <button type="button" class="kx-act kx-act-wa" title="Compartir por WhatsApp" aria-label="Compartir por WhatsApp">${ICONS.whatsapp}</button>
        <button type="button" class="kx-act kx-act-copy" title="Copiar link" aria-label="Copiar link">${ICONS.copy}</button>
        <button type="button" class="kx-act kx-act-agents" title="Ver en todos los agentes">${ICONS.agents}<span>Agentes</span></button>
      `;
      actions.addEventListener('click', (e) => {
        const btn = e.target.closest('.kx-act');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        if (btn.classList.contains('kx-act-wa')) shareWhatsApp(card);
        else if (btn.classList.contains('kx-act-copy')) copyCardLink(card);
        else if (btn.classList.contains('kx-act-agents')) openAgentsModal(card);
      });
      body.appendChild(actions);
    }
  }

  function decorateAll() {
    document.querySelectorAll('.product-card[data-base-url]').forEach(decorateCard);
    syncHearts();
  }

  // ---------- Compartir ----------
  async function currentLinkFor(card) {
    const link = await agentLink(card.getAttribute('data-base-url'), getSelectedAgent());
    if (link) return link;
    const href = card.querySelector('a[data-agent-link]')?.getAttribute('href') || '';
    return href.startsWith('http') ? href : '';
  }

  function shareWhatsApp(card) {
    const name = card.querySelector('.card-name')?.textContent.trim() || '';
    // Se abre la ventana enseguida (si no, el navegador la bloquea) y despues se carga el link
    const win = window.open('about:blank', '_blank');
    currentLinkFor(card).then(link => {
      if (!link) {
        if (win) win.close();
        toast('No se pudo armar el link');
        return;
      }
      const text = `${name}\n${link}`;
      const url = 'https://wa.me/?text=' + encodeURIComponent(text);
      if (win) {
        try { win.opener = null; } catch (e) { /* ignore */ }
        win.location.href = url;
      } else {
        window.location.href = url;
      }
    });
  }

  async function copyCardLink(card) {
    const link = await currentLinkFor(card);
    if (!link) {
      toast('No se pudo armar el link');
      return;
    }
    const ok = await copyText(link);
    toast(ok ? 'Link copiado' : 'No se pudo copiar el link');
  }

  // ---------- Ver en todos los agentes ----------
  function ensureAgentsModal() {
    let modal = document.getElementById('kxAgentsModal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'kxAgentsModal';
    modal.className = 'kx-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = `
      <div class="kx-modal-backdrop" data-kx-close></div>
      <div class="kx-modal-box" role="dialog" aria-modal="true" aria-labelledby="kxAgentsTitle">
        <div class="kx-modal-head">
          <div>
            <h3 id="kxAgentsTitle">Ver en todos los agentes</h3>
            <p class="kx-modal-sub"></p>
          </div>
          <button type="button" class="kx-modal-close" data-kx-close aria-label="Cerrar">${ICONS.close}</button>
        </div>
        <div class="kx-agent-list"></div>
      </div>
    `;
    modal.addEventListener('click', (e) => {
      if (e.target.closest('[data-kx-close]')) closeAgentsModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) closeAgentsModal();
    });
    document.body.appendChild(modal);
    return modal;
  }

  function closeAgentsModal() {
    const modal = document.getElementById('kxAgentsModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('kx-no-scroll');
  }

  async function openAgentsModal(card) {
    const modal = ensureAgentsModal();
    const name = card.querySelector('.card-name')?.textContent.trim() || '';
    const base = card.getAttribute('data-base-url');
    const selected = getSelectedAgent().toLowerCase();
    modal.querySelector('.kx-modal-sub').textContent = name;
    const list = modal.querySelector('.kx-agent-list');
    list.innerHTML = '<p class="kx-muted">Armando links...</p>';
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('kx-no-scroll');

    const rows = await Promise.all(AGENTS.map(async (agent) => ({ agent, link: await agentLink(base, agent.id) })));
    const valid = rows.filter(r => r.link && /^https?:\/\//.test(r.link));
    if (!valid.length) {
      list.innerHTML = '<p class="kx-muted">No se pudieron armar los links de este producto.</p>';
      return;
    }
    list.innerHTML = valid.map(({ agent, link }) => {
      const isCurrent = agent.id.toLowerCase() === selected;
      const logo = agent.logo
        ? `<img src="${esc(agent.logo)}" alt="" class="kx-agent-logo">`
        : `<span class="kx-agent-logo kx-agent-logo-text">${esc(agent.name.charAt(0))}</span>`;
      return `
        <div class="kx-agent-row${isCurrent ? ' is-current' : ''}">
          <a class="kx-agent-open" href="${esc(link)}" target="_blank" rel="noopener noreferrer">
            ${logo}
            <span class="kx-agent-name">${esc(agent.name)}</span>
            ${isCurrent ? '<span class="kx-agent-tag">Tu agente</span>' : ''}
          </a>
          <button type="button" class="kx-agent-copy" data-link="${esc(link)}" aria-label="Copiar link de ${esc(agent.name)}" title="Copiar link">${ICONS.copy}</button>
        </div>`;
    }).join('');
    list.querySelectorAll('.kx-agent-copy').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ok = await copyText(btn.getAttribute('data-link'));
        toast(ok ? 'Link copiado' : 'No se pudo copiar el link');
      });
    });
  }

  // ---------- Vista de favoritos (pagina de productos) ----------
  let favMode = false;
  let renderingFavs = false;

  function showFavorites() {
    const grid = document.getElementById('products-grid') || document.querySelector('.products-grid');
    if (!grid) return;
    favMode = true;
    document.body.classList.add('kx-fav-mode');
    const favs = loadFavs();
    const pagination = document.getElementById('paginationContainer');
    if (pagination) pagination.innerHTML = '';

    document.querySelectorAll('.rs-cat-pill.active').forEach(p => p.classList.remove('active'));
    document.getElementById('kxFavPill')?.classList.add('is-fav-active');

    if (!favs.length) {
      grid.innerHTML = `
        <div class="kx-empty">
          <div class="kx-empty-icon">${ICONS.heart}</div>
          <h3>Todavia no guardaste nada</h3>
          <p>Toca el corazon de cualquier producto y aparece aca. Se guarda en este navegador.</p>
        </div>`;
      return;
    }
    renderingFavs = true;
    try {
      window.renderProducts(favs);
    } finally {
      renderingFavs = false;
    }
  }

  function exitFavMode() {
    favMode = false;
    document.body.classList.remove('kx-fav-mode');
    document.getElementById('kxFavPill')?.classList.remove('is-fav-active');
  }

  function wantsFavsFromUrl() {
    return new URLSearchParams(window.location.search).get('favoritos') === '1';
  }

  function clearFavsFromUrl() {
    const url = new URL(window.location.href);
    if (url.searchParams.has('favoritos')) {
      url.searchParams.delete('favoritos');
      history.replaceState(null, '', url);
    }
    if (favMode) exitFavMode();
  }

  function setupFavoritesPill() {
    const pills = document.getElementById('catPillsScroll');
    if (!pills || document.getElementById('kxFavPill')) return;

    const pill = document.createElement('button');
    pill.type = 'button';
    pill.id = 'kxFavPill';
    pill.className = 'rs-cat-pill kx-fav-pill';
    pill.innerHTML = `${ICONS.heart}<span>Favoritos</span><span class="category-badge" data-kx-fav-count></span>`;
    pill.addEventListener('click', () => {
      showFavorites();
      const url = new URL(window.location.href);
      url.searchParams.set('favoritos', '1');
      url.searchParams.delete('page');
      history.replaceState(null, '', url);
    });
    pills.insertBefore(pill, pills.children[1] || null);

    // Cualquier otra categoria sale de la vista de favoritos
    pills.querySelectorAll('.rs-cat-pill:not(#kxFavPill)').forEach(p => {
      // Se registra en captura para limpiar antes de que la pagina recargue productos
      p.addEventListener('click', clearFavsFromUrl, true);
    });
    updateFavCounters();
  }

  // Si otra parte de la web vuelve a dibujar productos (busqueda, filtros), salir de favoritos
  function wrapRenderProducts() {
    const original = window.renderProducts;
    if (typeof original !== 'function' || original.__kxWrapped) return;
    const wrapped = function (products) {
      // Con productos.html?favoritos=1 la carga normal muestra favoritos
      if (!renderingFavs && wantsFavsFromUrl()) {
        showFavorites();
        return;
      }
      if (!renderingFavs && favMode) exitFavMode();
      const result = original.apply(this, arguments);
      decorateAll();
      return result;
    };
    wrapped.__kxWrapped = true;
    window.renderProducts = wrapped;
  }

  // ---------- Seccion "Recien agregados" (inicio) ----------
  function buildNewCard(product) {
    let images = [];
    if (typeof window.resolveProductImageSources === 'function') {
      window.resolveProductImageSources(product).forEach(src => {
        String(src || '').split(',').forEach(s => {
          s = s.trim();
          if (s && !images.includes(s)) images.push(s);
        });
      });
    }
    const placeholder = window.LOCAL_PRODUCT_PLACEHOLDER || '/images/placeholder-product.svg';
    images = images.filter(s => s !== placeholder);
    if (!images.length) images.push(placeholder);

    const card = document.createElement('article');
    card.className = 'product-card card';
    card.setAttribute('data-base-url', product.source_url || '');
    card.setAttribute('data-quality', String(product.calidad || '').toLowerCase());
    const name = esc(product.nombre || 'Producto');
    card.innerHTML = `
      <div class="card-img-wrap">
        <img src="${esc(images[0])}" alt="${name}" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fallback-srcs="${esc(images.slice(1).join('||'))}" data-images="${esc(JSON.stringify(images))}" class="card-img carousel-img" onerror="handleProductImageError(this)">
        <span class="featured-badge kx-new-badge">NUEVO</span>
      </div>
      <div class="card-body">
        <span class="card-cat">${esc(product.categoria || '')}</span>
        <h3 class="card-name">${name}</h3>
        <div class="card-price price-cny" data-price-cny="${esc(product.precio_cny || 0)}">¥${esc(product.precio_cny || 0)}</div>
        <a class="card-btn" href="javascript:void(0);" target="_blank" rel="noopener noreferrer" data-agent-link>Ver Producto</a>
      </div>`;
    return card;
  }

  function hasValidLink(product) {
    const base = getBaseUrl(product.source_url);
    return /weidian\.com|1688\.com|taobao\.com/i.test(base);
  }

  async function setupNewArrivals() {
    const featured = document.getElementById('homeFeaturedGrid');
    if (!featured || document.getElementById('kxNewGrid')) return;
    if (typeof window.getActiveCatalogProducts !== 'function') return;

    const featuredSection = featured.closest('section');
    const section = document.createElement('section');
    section.className = 'rs-section';
    section.innerHTML = `
      <div class="container">
        <div class="rs-section-header">
          <h2 class="rs-section-title">Recién Agregados</h2>
          <a href="productos.html" class="rs-view-more">Ver Productos <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg></a>
        </div>
        <div class="rs-product-scroll" id="kxNewGrid" aria-live="polite">
          <article class="rs-product-skeleton" aria-hidden="true"><div class="rs-skel-img"></div></article>
          <article class="rs-product-skeleton" aria-hidden="true"><div class="rs-skel-img"></div></article>
          <article class="rs-product-skeleton" aria-hidden="true"><div class="rs-skel-img"></div></article>
          <article class="rs-product-skeleton" aria-hidden="true"><div class="rs-skel-img"></div></article>
        </div>
      </div>`;
    featuredSection.parentNode.insertBefore(section, featuredSection.nextSibling);

    try {
      const products = await window.getActiveCatalogProducts();
      const recent = (products || [])
        .filter(p => p && p.created_at && hasValidLink(p))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, NEW_SECTION_COUNT);

      if (!recent.length) {
        section.remove();
        return;
      }
      const grid = document.getElementById('kxNewGrid');
      const frag = document.createDocumentFragment();
      recent.forEach(p => frag.appendChild(buildNewCard(p)));
      grid.innerHTML = '';
      grid.appendChild(frag);
      if (typeof window.updateProductLinks === 'function') window.updateProductLinks();
      const currency = localStorage.getItem('selectedCurrency') || 'CNY';
      if (typeof window.updateProductPrices === 'function') window.updateProductPrices(currency);
      decorateAll();
    } catch (e) {
      console.error('Error cargando productos nuevos:', e);
      section.remove();
    }
  }

  // ---------- Arranque ----------
  function init() {
    wrapRenderProducts();
    setupFavoritesPill();
    decorateAll();
    setupNewArrivals();

    // Tarjetas que aparecen despues (destacados, paginas, etc.)
    let pending = false;
    const observer = new MutationObserver(() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        decorateAll();
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Abrir favoritos directo con productos.html?favoritos=1
    if (wantsFavsFromUrl() && document.getElementById('kxFavPill')) showFavorites();

    // Buscar algo sale de la vista de favoritos
    document.querySelectorAll('#productSearch, #headerSearchGlobal, .header-search-input, input[type="search"]').forEach(input => {
      input.addEventListener('input', clearFavsFromUrl);
    });

    // Si cambian favoritos en otra pestana
    window.addEventListener('storage', (e) => {
      if (e.key === FAVS_KEY) {
        syncHearts();
        updateFavCounters();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
