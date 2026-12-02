/* ==========================================================================
   jean-ci Documentation Interactive Runtime
   Zero dependencies, progressive enhancement. All content remains 100%
   readable without JavaScript for CLI fetchers, web crawlers, and agents.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Clipboard helpers
     ------------------------------------------------------------------------ */
  function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    if (!ok) throw new Error('Fallback copy failed');
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    fallbackCopy(text);
  }

  /* ------------------------------------------------------------------------
     Theme toggle (light / dark)
     ------------------------------------------------------------------------ */
  const THEME_KEY = 'jean-ci-docs-theme';

  function readStoredTheme() {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (_) {
      // Storage may be blocked by browser privacy settings; fall back safely.
    }
    return null;
  }

  function writeStoredTheme(theme) {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch (_) {
      // Ignore storage write failures so theme switching still works in memory.
    }
  }

  function getPreferredTheme() {
    const saved = readStoredTheme();
    if (saved) return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      const next = theme === 'dark' ? 'light' : 'dark';
      btn.setAttribute('aria-label', 'Switch to ' + next + ' mode');
      btn.setAttribute('title', 'Switch to ' + next + ' mode');
    }
  }

  function wireThemeToggle() {
    applyTheme(getPreferredTheme());
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      writeStoredTheme(next);
      applyTheme(next);
    });
  }

  /* ------------------------------------------------------------------------
     Mobile sidebar drawer
     ------------------------------------------------------------------------ */
  function wireMobileSidebar() {
    const toggle = document.getElementById('mobile-menu-btn');
    const sidebar = document.getElementById('docs-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (!toggle || !sidebar) return;

    function setOpen(open) {
      sidebar.classList.toggle('open', open);
      if (backdrop) backdrop.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    }

    toggle.addEventListener('click', () => {
      setOpen(!sidebar.classList.contains('open'));
    });

    if (backdrop) {
      backdrop.addEventListener('click', () => setOpen(false));
    }

    sidebar.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && sidebar.classList.contains('open')) {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Code block Copy buttons
     ------------------------------------------------------------------------ */
  function wireCopyButtons() {
    document.querySelectorAll('[data-copy-target]').forEach((button) => {
      button.addEventListener('click', async () => {
        const id = button.getAttribute('data-copy-target');
        const source = id ? document.getElementById(id) : null;
        if (!source) return;
        const text = source.innerText.replace(/\n$/, '');
        const original = button.textContent;
        try {
          await copyText(text);
          button.dataset.copied = 'true';
          button.textContent = 'Copied';
        } catch (error) {
          button.textContent = 'Copy failed';
          console.error(error);
        }
        window.setTimeout(() => {
          button.dataset.copied = 'false';
          button.textContent = original || 'Copy';
        }, 1600);
      });
    });
  }

  /* ------------------------------------------------------------------------
     Copy Page as Markdown (Agent-friendly action)
     ------------------------------------------------------------------------ */
  function extractFallbackMarkdown() {
    const root = document.querySelector('.docs-article') || document.querySelector('main');
    if (!root) return document.title;
    const lines = [];
    root.querySelectorAll('h1, h2, h3, p, pre, li').forEach((el) => {
      if (el.closest('.page-meta-bar, .page-nav, .page-footer, .tabs-list')) return;
      const tag = el.tagName.toLowerCase();
      if (tag === 'h1') lines.push('# ' + el.textContent.replace(/#$/, '').trim(), '');
      else if (tag === 'h2') lines.push('## ' + el.textContent.replace(/#$/, '').trim(), '');
      else if (tag === 'h3') lines.push('### ' + el.textContent.replace(/#$/, '').trim(), '');
      else if (tag === 'pre') lines.push('```', el.innerText.trim(), '```', '');
      else if (tag === 'li') lines.push('- ' + el.innerText.trim());
      else if (tag === 'p' && !el.closest('li')) lines.push(el.innerText.trim(), '');
    });
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  function wireCopyMarkdownButtons() {
    document.querySelectorAll('[data-copy-md]').forEach((button) => {
      button.addEventListener('click', async () => {
        const mdPath = button.getAttribute('data-copy-md');
        const labelNode = button.querySelector('.action-label') || button;
        const original = labelNode.textContent;
        try {
          let markdown = '';
          if (mdPath && window.location.protocol !== 'file:') {
            const response = await fetch(mdPath, { headers: { Accept: 'text/markdown, text/plain' } });
            if (response.ok) {
              markdown = await response.text();
            }
          }
          if (!markdown) {
            markdown = extractFallbackMarkdown();
          }
          await copyText(markdown);
          button.dataset.copied = 'true';
          labelNode.textContent = 'Copied Markdown';
        } catch (error) {
          labelNode.textContent = 'Copy failed';
          console.error(error);
        }
        window.setTimeout(() => {
          button.dataset.copied = 'false';
          labelNode.textContent = original || 'Copy Markdown';
        }, 1800);
      });
    });
  }

  /* ------------------------------------------------------------------------
     Progressive-enhancement Tabs
     ------------------------------------------------------------------------ */
  function wireTabs() {
    document.querySelectorAll('[data-tabs]').forEach((container) => {
      const buttons = Array.from(container.querySelectorAll('[role="tab"]'));
      const panels = Array.from(container.querySelectorAll('[role="tabpanel"]'));
      if (!buttons.length || !panels.length) return;

      container.classList.add('js-tabs-ready');

      function selectTab(index, focus) {
        buttons.forEach((btn, idx) => {
          const active = idx === index;
          btn.setAttribute('aria-selected', active ? 'true' : 'false');
          btn.tabIndex = active ? 0 : -1;
        });
        panels.forEach((panel, idx) => {
          panel.hidden = idx !== index;
        });
        if (focus) buttons[index].focus();
      }

      const initialIndex = Math.max(
        0,
        buttons.findIndex((b) => b.getAttribute('aria-selected') === 'true')
      );
      selectTab(initialIndex, false);

      buttons.forEach((btn, idx) => {
        btn.addEventListener('click', () => selectTab(idx, false));
        btn.addEventListener('keydown', (event) => {
          if (event.key === 'ArrowRight') {
            event.preventDefault();
            selectTab((idx + 1) % buttons.length, true);
          } else if (event.key === 'ArrowLeft') {
            event.preventDefault();
            selectTab((idx - 1 + buttons.length) % buttons.length, true);
          }
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     Active Table of Contents tracking + Heading anchor links
     ------------------------------------------------------------------------ */
  function wireTocAndAnchors() {
    const article = document.querySelector('.docs-article');
    if (article) {
      article.querySelectorAll('h2[id], h3[id]').forEach((heading) => {
        if (heading.querySelector('.heading-anchor')) return;
        const anchor = document.createElement('a');
        anchor.className = 'heading-anchor';
        anchor.href = '#' + heading.id;
        anchor.setAttribute('aria-label', 'Link to ' + heading.textContent.trim());
        anchor.textContent = '#';
        heading.appendChild(anchor);
      });
    }

    const tocLinks = Array.from(document.querySelectorAll('.toc-list a[href^="#"]'));
    if (!tocLinks.length || typeof IntersectionObserver === 'undefined') return;

    const map = new Map();
    tocLinks.forEach((link) => {
      const id = link.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (target) map.set(target, link);
    });

    if (!map.size) return;

    let activeLink = tocLinks[0];
    activeLink.classList.add('active');

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length) {
          const next = map.get(visible[0].target);
          if (next && next !== activeLink) {
            if (activeLink) activeLink.classList.remove('active');
            next.classList.add('active');
            activeLink = next;
          }
        }
      },
      { rootMargin: '-76px 0px -68% 0px', threshold: 0 }
    );

    map.forEach((_, heading) => observer.observe(heading));
  }

  /* ------------------------------------------------------------------------
     Command Palette Search (Cmd+K / Ctrl+K / /)
     ------------------------------------------------------------------------ */
  function wireSearch() {
    const triggers = document.querySelectorAll('[data-search-open]');
    if (!triggers.length) return;

    const modal = document.createElement('div');
    modal.className = 'search-modal';
    modal.id = 'docs-search-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Search documentation');
    modal.innerHTML =
      '<div class="search-dialog">' +
        '<div class="search-input-row">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
          '<input type="search" id="docs-search-input" class="search-input" placeholder="Search jean-ci docs, MCP tools, env vars, prompts..." autocomplete="off" />' +
          '<kbd class="kbd-hint">ESC</kbd>' +
        '</div>' +
        '<div id="docs-search-results" class="search-results" role="listbox"></div>' +
        '<div class="search-footer">' +
          '<span>↑↓ Navigate · ↵ Open</span>' +
          '<a href="./llms.txt">Agent index: llms.txt</a>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);

    const input = modal.querySelector('#docs-search-input');
    const resultsEl = modal.querySelector('#docs-search-results');

    let indexData = null;
    let selectedIdx = 0;
    let currentItems = [];

    async function loadIndex() {
      if (indexData) return indexData;
      try {
        const res = await fetch('./search-index.json');
        if (res.ok) {
          const json = await res.json();
          indexData = Array.isArray(json.entries) ? json.entries : [];
          return indexData;
        }
      } catch (err) {
        console.warn('Could not load search-index.json', err);
      }
      indexData = [];
      return indexData;
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function scoreItem(item, terms) {
      const title = (item.title || '').toLowerCase();
      const section = (item.section || '').toLowerCase();
      const body = (item.summary || '').toLowerCase();
      const tags = (item.keywords || []).join(' ').toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (title.includes(term)) score += 10;
        else if (tags.includes(term)) score += 6;
        else if (section.includes(term)) score += 4;
        else if (body.includes(term)) score += 2;
        else return 0;
      }
      return score;
    }

    function renderResults(query) {
      const q = (query || '').trim().toLowerCase();
      const items = indexData || [];
      if (!q) {
        currentItems = items.filter((item) => item.kind === 'page').slice(0, 9);
      } else {
        const terms = q.split(/\s+/).filter(Boolean);
        currentItems = items
          .map((item) => ({ item, score: scoreItem(item, terms) }))
          .filter((x) => x.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 12)
          .map((x) => x.item);
      }
      selectedIdx = 0;
      if (!currentItems.length) {
        resultsEl.innerHTML =
          '<div class="search-empty">No matching docs found. Try searching for <code>mcp</code>, <code>quickstart</code>, <code>approval</code>, or <code>coolify</code>.</div>';
        return;
      }
      resultsEl.innerHTML = currentItems
        .map(
          (item, idx) =>
            '<a class="search-result-item' +
            (idx === 0 ? ' selected' : '') +
            '" href="' +
            escapeHtml(item.url) +
            '" role="option" data-idx="' +
            idx +
            '">' +
              '<div class="search-result-head">' +
                '<span class="search-result-title">' +
                escapeHtml(item.title) +
                '</span>' +
                '<span class="search-result-section">' +
                escapeHtml(item.section || 'Docs') +
                '</span>' +
              '</div>' +
              '<div class="search-result-snippet">' +
                escapeHtml(item.summary || '') +
              '</div>' +
            '</a>'
        )
        .join('');
    }

    function updateSelected(nextIdx) {
      if (!currentItems.length) return;
      selectedIdx = (nextIdx + currentItems.length) % currentItems.length;
      const nodes = resultsEl.querySelectorAll('.search-result-item');
      nodes.forEach((node, idx) => {
        node.classList.toggle('selected', idx === selectedIdx);
        if (idx === selectedIdx) node.scrollIntoView({ block: 'nearest' });
      });
    }

    async function openModal() {
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      await loadIndex();
      renderResults(input.value);
      window.setTimeout(() => input.focus(), 10);
    }

    function closeModal() {
      modal.classList.remove('open');
      document.body.style.overflow = '';
    }

    triggers.forEach((trigger) => {
      trigger.addEventListener('click', openModal);
    });

    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeModal();
    });

    resultsEl.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('.search-result-item')) {
        closeModal();
      }
    });

    input.addEventListener('input', () => renderResults(input.value));

    input.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        updateSelected(selectedIdx + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        updateSelected(selectedIdx - 1);
      } else if (event.key === 'Enter' && currentItems[selectedIdx]) {
        event.preventDefault();
        const url = currentItems[selectedIdx].url;
        closeModal();
        window.location.href = url;
      } else if (event.key === 'Escape') {
        closeModal();
      }
    });

    document.addEventListener('keydown', (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (modal.classList.contains('open')) closeModal();
        else openModal();
        return;
      }
      if (
        event.key === '/' &&
        !modal.classList.contains('open') &&
        document.activeElement &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        event.preventDefault();
        openModal();
      } else if (event.key === 'Escape' && modal.classList.contains('open')) {
        closeModal();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    wireThemeToggle();
    wireMobileSidebar();
    wireCopyButtons();
    wireCopyMarkdownButtons();
    wireTabs();
    wireTocAndAnchors();
    wireSearch();
  });
})();
