/**
 * Kraków — Guida a piedi
 * Tema, filtro giorno, toggle cibo, checklist avanzamento,
 * barra progressione, drawer consigli, ricerca live, convertitore PLN↔EUR.
 * SPA: 4 viste gestite da tabbar.
 * Vanilla JS. Nessuna dipendenza.
 */
(function () {
  'use strict';

  const RATE = 4.47;
  const STORAGE_THEME = 'cracovia.theme';
  const STORAGE_VIEW  = 'cracovia.view';

  let currentDay   = 'all';
  let currentQuery = '';
  let currentView  = 'itinerario';
  // ---------- DOM ----------
  const themeToggle   = document.getElementById('themeToggle');
  const dayNav        = document.getElementById('dayNav');
  const dayChips      = dayNav ? dayNav.querySelectorAll('.daynav__chip') : [];
  const dayCards      = document.querySelectorAll('.day');
  const searchInput   = document.getElementById('searchInput');
  const searchClear   = document.getElementById('searchClear');
  const searchResults = document.getElementById('searchResults');
  const tabbar        = document.getElementById('tabbar');
  const tabBtns       = tabbar ? tabbar.querySelectorAll('.tabbar__btn') : [];
  const views         = Array.from(document.querySelectorAll('.view'));
  const plnInput      = document.getElementById('plnInput');
  const eurInput      = document.getElementById('eurInput');


  const VIEW_ID = {
    itinerario: 'itinerario',
    mangiare:   'cibi',
    trasferimenti: 'aeroporto',
    valuta:     'convertitore'
  };
  const ID_VIEW = Object.fromEntries(Object.entries(VIEW_ID).map(([k,v]) => [v, k]));

  // ---------- INIT ----------
  function init() {
    loadTheme();
    setupTheme();
    if (tabBtns.length) setupTabbar();
    if (dayChips.length) setupDayNav();
    if (searchInput)     setupSearch();
    if (plnInput)        setupConverter();
    checkUrlHash();
  }

  // ---------- TEMA ----------
  function loadTheme() {
    const saved = localStorage.getItem(STORAGE_THEME);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) document.body.classList.add('dark');
  }
  function setupTheme() {
    themeToggle.addEventListener('click', () => {
      const isDark = document.body.classList.toggle('dark');
      localStorage.setItem(STORAGE_THEME, isDark ? 'dark' : 'light');
    });
  }

  // ---------- TABBAR / VISTE ----------
  function setupTabbar() {
    tabBtns.forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.target, true)));
  }
  function switchView(view, scrollUp) {
    if (!VIEW_ID[view]) view = 'itinerario';
    currentView = view;
    tabBtns.forEach(b => b.classList.toggle('is-active', b.dataset.target === view));
    views.forEach(v => v.classList.toggle('is-current', v.dataset.view === view));
    document.body.dataset.view = view;
    if (!currentQuery) clearHighlights();
    localStorage.setItem(STORAGE_VIEW, view);
    if (scrollUp) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- FILTRO GIORNO ----------
  function setupDayNav() {
    dayChips.forEach(chip => chip.addEventListener('click', () => selectDay(chip)));
  }
  function selectDay(chip) {
    dayChips.forEach(c => c.classList.remove('is-active'));
    chip.classList.add('is-active');
    currentDay = chip.dataset.day;
    applyFilters();
  }

  // ---------- RICERCA ----------
  function setupSearch() {
    searchInput.addEventListener('input', handleSearch);
    searchClear.addEventListener('click', clearSearch);
    window.__searchIndex = Array.from(document.querySelectorAll('.day, .food, .airport__card, .ticket')).map(el => ({
      el,
      text: el.textContent.toLowerCase(),
      day:  el.dataset.day || (el.closest('.day') ? el.closest('.day').dataset.day : 'all'),
      view: el.closest('.view') ? el.closest('.view').dataset.view : 'itinerario',
    }));
  }
  function handleSearch() {
    currentQuery = searchInput.value.trim().toLowerCase();
    toggleClear();
    if (currentQuery) {
      const firstMatch = window.__searchIndex.find(it =>
        it.text.includes(currentQuery) &&
        (currentDay === 'all' || it.day === currentDay || it.day === 'all')
      );
      if (firstMatch && firstMatch.view !== currentView) switchView(firstMatch.view, false);
      applyFilters();
      highlightAcrossViews(currentQuery);
    } else {
      clearHighlights();
      applyFilters();
    }
    updateSearchCount();
  }
  function clearSearch() {
    searchInput.value = '';
    currentQuery = '';
    toggleClear();
    clearHighlights();
    applyFilters();
    updateSearchCount();
    searchInput.focus();
  }
  function toggleClear() {
    searchClear.style.display = searchInput.value ? 'inline' : 'none';
  }
  function updateSearchCount() {
    if (!currentQuery) { searchResults.textContent = ''; return; }
    const matches = window.__searchIndex.filter(it =>
      it.text.includes(currentQuery) &&
      (currentDay === 'all' || it.day === currentDay || it.day === 'all')
    ).length;
    searchResults.textContent = matches === 0
      ? `Nessun risultato per "${searchInput.value}"`
      : `${matches} risultat${matches === 1 ? 'o' : 'i'} per "${searchInput.value}"`;
  }

  // ---------- FILTRI COMBINATI ----------
  function applyFilters() {
    dayCards.forEach(card => {
      const day = card.dataset.day;
      const text = card.textContent.toLowerCase();
      const dayMatch   = currentDay === 'all' || day === currentDay;
      const queryMatch = !currentQuery || text.includes(currentQuery);
      card.classList.toggle('is-hidden', !(dayMatch && queryMatch));
    });
    document.querySelectorAll('.food, .airport__card, .ticket').forEach(el => {
      el.classList.toggle('is-hidden', currentQuery ? !el.textContent.toLowerCase().includes(currentQuery) : false);
    });
  }

  // ---------- HIGHLIGHT ----------
  function highlightAcrossViews(query) {
    clearHighlights();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (p.closest('script,style,.search__results,.day.is-hidden,.food.is-hidden,.airport__card.is-hidden,.ticket.is-hidden,.tabbar,.drawer'))
          return NodeFilter.FILTER_REJECT;
        return node.nodeValue.toLowerCase().includes(query) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      },
    });
    const nodes = [];
    let n; while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(node => {
      const text = node.nodeValue;
      const idx = text.toLowerCase().indexOf(query);
      if (idx === -1) return;
      const before = document.createTextNode(text.slice(0, idx));
      const mark = document.createElement('mark');
      mark.textContent = text.slice(idx, idx + query.length);
      mark.className = 'search-mark';
      const after = document.createTextNode(text.slice(idx + query.length));
      const frag = document.createDocumentFragment();
      frag.appendChild(before); frag.appendChild(mark); frag.appendChild(after);
      node.parentNode.replaceChild(frag, node);
    });
  }
  function clearHighlights() {
    document.querySelectorAll('mark.search-mark').forEach(m => {
      m.parentNode.replaceChild(document.createTextNode(m.textContent), m);
    });
  }


  // ---------- HASH ----------
  function checkUrlHash() {
    const hash = window.location.hash;
    const dayMatch = hash && hash.match(/^#day-(\d+)$/);
    if (dayMatch) {
      const day = dayMatch[1];
      const chip = Array.from(dayChips).find(c => c.dataset.day === day);
      if (chip) selectDay(chip);
      switchView('itinerario', false);
      setTimeout(() => {
        const target = document.getElementById('day-' + day);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      return;
    }
    if (hash) {
      const v = hash.slice(1);
      if (VIEW_ID[v]) { switchView(v, false); return; }
      const target = document.querySelector(hash);
      if (target && target.classList.contains('view')) switchView(target.dataset.view, false);
    }
    if (!hash) {
      const saved = localStorage.getItem(STORAGE_VIEW);
      switchView(saved && VIEW_ID[saved] ? saved : 'itinerario', false);
    }
  }

  // ---------- CONVERTER ----------
  function parseLocal(str) {
    const s = String(str || '').trim().replace(/\s/g, '').replace(',', '.');
    if (s === '') return NaN;
    return parseFloat(s);
  }
  function formatNum(n) {
    if (!isFinite(n)) return '';
    return n.toFixed(2).replace('.', ',').replace(/,00$/, '');
  }
  function setupConverter() {
    plnInput.addEventListener('input', () => {
      const v = parseLocal(plnInput.value);
      eurInput.value = !isFinite(v) || v === 0 ? '' : formatNum(v / RATE);
    });
    eurInput.addEventListener('input', () => {
      const v = parseLocal(eurInput.value);
      plnInput.value = !isFinite(v) || v === 0 ? '' : formatNum(v * RATE);
    });
  }

  // ---------- GO ----------
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
