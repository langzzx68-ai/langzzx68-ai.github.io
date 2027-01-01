/* ==========================================================================
   langzzx Portfolio — Interactive Client Script
   Handles: Theme toggle, responsive navbar measurement, copy-to-clipboard,
   search jump, project filters + modal preview, stack switcher, WA builder.
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Toast helper
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2200);
  }

  /* ------------------------------------------------------------------------
     2. Two-state Dark Mode Toggle synced with <meta name="color-scheme">
     ------------------------------------------------------------------------ */
  const schemeMeta = document.querySelector('meta[name="color-scheme"]');
  const themeBtn = document.getElementById('theme-toggle');
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

  function getStoredScheme() {
    try {
      return localStorage.getItem('color-scheme');
    } catch {
      return null;
    }
  }

  function applyScheme(value) {
    if (!schemeMeta) return;
    schemeMeta.content = value ?? 'light dark';
    if (themeBtn) {
      const effectiveDark = value === 'dark' || (!value && systemDark.matches);
      themeBtn.setAttribute(
        'aria-label',
        effectiveDark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'
      );
      themeBtn.setAttribute(
        'title',
        effectiveDark ? 'Mode terang' : 'Mode gelap'
      );
    }
  }

  applyScheme(getStoredScheme());

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = getStoredScheme();
      const renderedDark = current === 'dark' || (!current && systemDark.matches);
      const target = renderedDark ? 'light' : 'dark';
      const systemName = systemDark.matches ? 'dark' : 'light';

      try {
        if (target === systemName) {
          localStorage.removeItem('color-scheme');
          applyScheme(null);
        } else {
          localStorage.setItem('color-scheme', target);
          applyScheme(target);
        }
      } catch {
        applyScheme(target);
      }
      showToast(target === 'dark' ? 'Mode gelap aktif' : 'Mode terang aktif');
    });
  }

  window.addEventListener('storage', (e) => {
    if (e.key === 'color-scheme') applyScheme(e.newValue);
  });

  /* ------------------------------------------------------------------------
     3. Responsive Popover Navbar (ResizeObserver measurement)
     ------------------------------------------------------------------------ */
  const header = document.querySelector('.site-header');
  const headerInner = header?.querySelector('.header-inner');
  const siteMenu = document.getElementById('site-menu');
  let lastCollapsedWidth = 0;

  function syncNavLayout() {
    if (!header || !headerInner || !siteMenu) return;
    const wasOpen = siteMenu.matches?.(':popover-open') ?? false;
    const isCurrentlyWide = header.classList.contains('is-wide');
    const currentWidth = headerInner.clientWidth;

    // Avoid thrashing while collapsed unless container grew wider
    if (!isCurrentlyWide && currentWidth <= lastCollapsedWidth) return;

    header.classList.add('is-measuring');
    header.classList.add('is-wide');
    siteMenu.removeAttribute('popover');

    const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth + 1;

    if (fitsInline) {
      lastCollapsedWidth = 0;
    } else {
      header.classList.remove('is-wide');
      siteMenu.setAttribute('popover', 'auto');
      lastCollapsedWidth = currentWidth;
      if (wasOpen && typeof siteMenu.showPopover === 'function') {
        try {
          siteMenu.showPopover();
        } catch {
          // ignore if already open
        }
      }
    }

    requestAnimationFrame(() => header.classList.remove('is-measuring'));
  }

  if (header && headerInner && siteMenu) {
    // Initial measurement
    syncNavLayout();
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => syncNavLayout());
      ro.observe(header);
      ro.observe(siteMenu);
    } else {
      window.addEventListener('resize', syncNavLayout);
    }
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        lastCollapsedWidth = 0;
        syncNavLayout();
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. Copy to Clipboard buttons
     ------------------------------------------------------------------------ */
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-copy], [data-copy-target]');
    if (!btn) return;

    let text = btn.getAttribute('data-copy');
    if (!text) {
      const targetId = btn.getAttribute('data-copy-target');
      const targetEl = targetId ? document.getElementById(targetId) : null;
      text = targetEl?.innerText ?? '';
    }
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text.trim());
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text.trim();
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }

    const label = btn.getAttribute('data-copy-label') || 'Disalin ke clipboard!';
    showToast(label);

    const span = btn.querySelector('.copy-text');
    if (span) {
      const prev = span.textContent;
      span.textContent = 'Tersalin!';
      setTimeout(() => (span.textContent = prev), 1400);
    }
  });

  /* ------------------------------------------------------------------------
     5. Scroll Reveal (IntersectionObserver)
     ------------------------------------------------------------------------ */
  const revealItems = document.querySelectorAll('.reveal');
  if (revealItems.length > 0 && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08 }
    );
    revealItems.forEach((el) => io.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------------------
     6. Home Quick Jump Search Form
     ------------------------------------------------------------------------ */
  const jumpForm = document.getElementById('hero-search-form');
  if (jumpForm) {
    jumpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = (jumpForm.querySelector('input')?.value || '').trim().toLowerCase();
      if (!q) {
        window.location.href = 'project.html';
        return;
      }
      if (/kontak|contact|wa|whatsapp|tele|telegram|tiktok|chat|hubungi/.test(q)) {
        window.location.href = 'contact.html';
      } else if (/about|tentang|profil|bio|siapa/.test(q)) {
        window.location.href = 'about.html';
      } else if (/stack|skill|node|js|javascript|laravel|php|python|bahasa/.test(q)) {
        window.location.href = 'stack.html';
      } else {
        window.location.href = `project.html?q=${encodeURIComponent(q)}`;
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. Projects Page — Filter, Search & Code Preview Modal (<dialog>)
     ------------------------------------------------------------------------ */
  const projectGrid = document.getElementById('project-grid');
  if (projectGrid) {
    const cards = Array.from(projectGrid.querySelectorAll('[data-category]'));
    const filterBtns = document.querySelectorAll('[data-filter]');
    const searchInput = document.getElementById('project-search');
    const emptyState = document.getElementById('project-empty');

    let activeFilter = 'all';

    // Read ?q= from URL if redirected from home search
    const params = new URLSearchParams(window.location.search);
    const initialQuery = params.get('q');
    if (initialQuery && searchInput) {
      searchInput.value = initialQuery;
    }

    function applyProjectFilters() {
      const q = (searchInput?.value || '').trim().toLowerCase();
      let visibleCount = 0;

      for (const card of cards) {
        const cats = (card.dataset.category || '').split(' ');
        const hay = (card.dataset.search || card.textContent || '').toLowerCase();
        const matchCat = activeFilter === 'all' || cats.includes(activeFilter);
        const matchQuery = !q || hay.includes(q);
        const show = matchCat && matchQuery;
        card.classList.toggle('hidden', !show);
        if (show) visibleCount++;
      }

      if (emptyState) emptyState.classList.toggle('hidden', visibleCount > 0);
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter || 'all';
        filterBtns.forEach((b) =>
          b.setAttribute('aria-pressed', String(b === btn))
        );
        applyProjectFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', applyProjectFilters);
    }

    applyProjectFilters();

    // Preview Modal
    const dialog = document.getElementById('code-dialog');
    const dialogTitle = document.getElementById('dialog-title');
    const dialogDesc = document.getElementById('dialog-desc');
    const dialogCode = document.getElementById('dialog-code');
    const dialogLang = document.getElementById('dialog-lang');
    const dialogCopy = document.getElementById('dialog-copy');
    const dialogClose = document.getElementById('dialog-close');

    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-preview]');
      if (!trigger || !dialog) return;
      const card = trigger.closest('.code-sheet');
      if (!card) return;

      const title = card.querySelector('.code-filename')?.textContent || 'snippet';
      const desc = card.dataset.desc || '';
      const lang = card.dataset.lang || 'Code';
      const rawCode = card.querySelector('pre')?.innerText || '';

      if (dialogTitle) dialogTitle.textContent = title;
      if (dialogDesc) dialogDesc.textContent = desc;
      if (dialogLang) dialogLang.textContent = lang;
      if (dialogCode) dialogCode.textContent = rawCode;
      if (dialogCopy) dialogCopy.setAttribute('data-copy', rawCode);

      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    });

    if (dialogClose && dialog) {
      dialogClose.addEventListener('click', () => dialog.close());
    }

    if (dialog) {
      dialog.addEventListener('click', (e) => {
        if (e.target === dialog) dialog.close();
      });
    }
  }

  /* ------------------------------------------------------------------------
     8. Stack Page — Interactive Code Example Switcher
     ------------------------------------------------------------------------ */
  const stackCards = document.querySelectorAll('.stack-card[data-stack]');
  const stackFilename = document.getElementById('stack-code-filename');
  const stackPre = document.getElementById('stack-code-pre');
  const stackGutter = document.getElementById('stack-code-gutter');
  const stackLangText = document.getElementById('stack-code-lang');
  const stackLangDot = document.getElementById('stack-code-dot');
  const stackCopyBtn = document.getElementById('stack-code-copy');

  const stackSnippets = {
    node: {
      filename: 'server.js',
      lang: 'Node.js (ESM)',
      dot: 'JS',
      dotClass: 'lang-dot--node',
      raw: `import http from 'node:http';\n\nconst server = http.createServer((req, res) => {\n  if (req.url === '/api/health') {\n    res.writeHead(200, { 'Content-Type': 'application/json' });\n    return res.end(JSON.stringify({ ok: true, dev: 'langzzx' }));\n  }\n  res.writeHead(404).end('Not found');\n});\n\nserver.listen(3000, () => console.log('Ready :3000'));`,
      html: `<span class="tok-kw">import</span> http <span class="tok-kw">from</span> <span class="tok-str">'node:http'</span>;\n\n<span class="tok-kw">const</span> server = http.<span class="tok-fn">createServer</span>((req, res) => {\n  <span class="tok-kw">if</span> (req.url === <span class="tok-str">'/api/health'</span>) {\n    res.<span class="tok-fn">writeHead</span>(<span class="tok-num">200</span>, { <span class="tok-str">'Content-Type'</span>: <span class="tok-str">'application/json'</span> });\n    <span class="tok-kw">return</span> res.<span class="tok-fn">end</span>(JSON.<span class="tok-fn">stringify</span>({ ok: <span class="tok-kw">true</span>, dev: <span class="tok-str">'langzzx'</span> }));\n  }\n  res.<span class="tok-fn">writeHead</span>(<span class="tok-num">404</span>).<span class="tok-fn">end</span>(<span class="tok-str">'Not found'</span>);\n});\n\nserver.<span class="tok-fn">listen</span>(<span class="tok-num">3000</span>, () => console.<span class="tok-fn">log</span>(<span class="tok-str">'Ready :3000'</span>));`
    },
    js: {
      filename: 'fetch-api.js',
      lang: 'JavaScript',
      dot: 'JS',
      dotClass: 'lang-dot--js',
      raw: `export async function getUser(username) {\n  const res = await fetch(\`https://api.example.com/u/\${username}\`);\n  if (!res.ok) throw new Error('Gagal ambil data');\n  const data = await res.json();\n  return {\n    name: data.name ?? 'langzzx',\n    role: 'Backend Developer',\n    verified: true\n  };\n}`,
      html: `<span class="tok-kw">export async function</span> <span class="tok-fn">getUser</span>(username) {\n  <span class="tok-kw">const</span> res = <span class="tok-kw">await</span> <span class="tok-fn">fetch</span>(<span class="tok-str">\`https://api.example.com/u/\${username}\`</span>);\n  <span class="tok-kw">if</span> (!res.ok) <span class="tok-kw">throw new</span> <span class="tok-fn">Error</span>(<span class="tok-str">'Gagal ambil data'</span>);\n  <span class="tok-kw">const</span> data = <span class="tok-kw">await</span> res.<span class="tok-fn">json</span>();\n  <span class="tok-kw">return</span> {\n    name: data.name ?? <span class="tok-str">'langzzx'</span>,\n    role: <span class="tok-str">'Backend Developer'</span>,\n    verified: <span class="tok-kw">true</span>\n  };\n}`
    },
    laravel: {
      filename: 'routes/api.php',
      lang: 'Laravel',
      dot: 'LV',
      dotClass: 'lang-dot--laravel',
      raw: `<?php\nuse Illuminate\\Support\\Facades\\Route;\nuse App\\Http\\Controllers\\ProjectController;\n\nRoute::prefix('v1')->group(function () {\n    Route::get('/ping', fn () => response()->json([\n        'status' => 'online',\n        'author' => 'langzzx',\n    ]));\n    Route::apiResource('projects', ProjectController::class);\n});`,
      html: `<span class="tok-cm">&lt;?php</span>\n<span class="tok-kw">use</span> Illuminate\\Support\\Facades\\Route;\n<span class="tok-kw">use</span> App\\Http\\Controllers\\ProjectController;\n\nRoute::<span class="tok-fn">prefix</span>(<span class="tok-str">'v1'</span>)->group(<span class="tok-kw">function</span> () {\n    Route::<span class="tok-fn">get</span>(<span class="tok-str">'/ping'</span>, <span class="tok-kw">fn</span> () => <span class="tok-fn">response</span>()->json([\n        <span class="tok-str">'status'</span> => <span class="tok-str">'online'</span>,\n        <span class="tok-str">'author'</span> => <span class="tok-str">'langzzx'</span>,\n    ]));\n    Route::<span class="tok-fn">apiResource</span>(<span class="tok-str">'projects'</span>, ProjectController::<span class="tok-kw">class</span>);\n});`
    },
    php: {
      filename: 'response.php',
      lang: 'PHP',
      dot: 'PHP',
      dotClass: 'lang-dot--php',
      raw: `<?php\ndeclare(strict_types=1);\n\nfunction jsonResponse(array $payload, int $code = 200): void {\n    http_response_code($code);\n    header('Content-Type: application/json; charset=utf-8');\n    echo json_encode($payload, JSON_PRETTY_PRINT);\n}\n\njsonResponse(['hello' => 'langzzx', 'focus' => 'backend']);`,
      html: `<span class="tok-cm">&lt;?php</span>\n<span class="tok-kw">declare</span>(strict_types=<span class="tok-num">1</span>);\n\n<span class="tok-kw">function</span> <span class="tok-fn">jsonResponse</span>(<span class="tok-kw">array</span> $payload, <span class="tok-kw">int</span> $code = <span class="tok-num">200</span>): <span class="tok-kw">void</span> {\n    <span class="tok-fn">http_response_code</span>($code);\n    <span class="tok-fn">header</span>(<span class="tok-str">'Content-Type: application/json; charset=utf-8'</span>);\n    <span class="tok-kw">echo</span> <span class="tok-fn">json_encode</span>($payload, JSON_PRETTY_PRINT);\n}\n\n<span class="tok-fn">jsonResponse</span>([<span class="tok-str">'hello'</span> => <span class="tok-str">'langzzx'</span>, <span class="tok-str">'focus'</span> => <span class="tok-str">'backend'</span>]);`
    },
    python: {
      filename: 'app.py',
      lang: 'Python',
      dot: 'PY',
      dotClass: 'lang-dot--py',
      raw: `from dataclasses import dataclass\n\n@dataclass\nclass Developer:\n    name: str = "langzzx"\n    focus: str = "backend"\n    stack: tuple[str, ...] = ("Node.js", "JS", "Laravel", "PHP", "Python")\n\ndev = Developer()\nprint(f"{dev.name} — {dev.focus} ({len(dev.stack)} stack)")`,
      html: `<span class="tok-kw">from</span> dataclasses <span class="tok-kw">import</span> dataclass\n\n<span class="tok-fn">@dataclass</span>\n<span class="tok-kw">class</span> Developer:\n    name: str = <span class="tok-str">"langzzx"</span>\n    focus: str = <span class="tok-str">"backend"</span>\n    stack: tuple[str, ...] = (<span class="tok-str">"Node.js"</span>, <span class="tok-str">"JS"</span>, <span class="tok-str">"Laravel"</span>, <span class="tok-str">"PHP"</span>, <span class="tok-str">"Python"</span>)\n\ndev = <span class="tok-fn">Developer</span>()\n<span class="tok-fn">print</span>(<span class="tok-str">f"{dev.name} — {dev.focus} ({len(dev.stack)} stack)"</span>)`
    }
  };

  if (stackCards.length > 0 && stackPre) {
    stackCards.forEach((card) => {
      card.addEventListener('click', () => {
        const key = card.dataset.stack;
        const snippet = stackSnippets[key];
        if (!snippet) return;

        stackCards.forEach((c) =>
          c.setAttribute('aria-pressed', String(c === card))
        );

        if (stackFilename) stackFilename.textContent = snippet.filename;
        stackPre.innerHTML = snippet.html;
        if (stackLangText) stackLangText.textContent = snippet.lang;
        if (stackLangDot) {
          stackLangDot.textContent = snippet.dot;
          stackLangDot.className = `lang-dot ${snippet.dotClass}`;
        }
        if (stackGutter) {
          const lineCount = snippet.raw.split('\n').length;
          stackGutter.innerHTML = Array.from(
            { length: lineCount },
            (_, i) => `<span>${i + 1}</span>`
          ).join('');
        }
        if (stackCopyBtn) stackCopyBtn.setAttribute('data-copy', snippet.raw);
      });
    });
  }

  /* ------------------------------------------------------------------------
     9. Contact Page — WhatsApp Quick Message Builder
     ------------------------------------------------------------------------ */
  const waForm = document.getElementById('wa-form');
  if (waForm) {
    waForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (document.getElementById('wa-name')?.value || '').trim();
      const topic = (document.getElementById('wa-topic')?.value || 'Kolaborasi').trim();
      const msg = (document.getElementById('wa-msg')?.value || '').trim();

      const lines = [
        `Halo langzzx! 👋`,
        name ? `Saya ${name}.` : '',
        `Topik: ${topic}`,
        msg ? `Pesan: ${msg}` : ''
      ].filter(Boolean);

      const url = `https://wa.me/6282372884351?text=${encodeURIComponent(lines.join('\n'))}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      showToast('Membuka WhatsApp...');
    });
  }
})();
