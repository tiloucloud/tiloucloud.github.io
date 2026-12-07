/*
 * Waraqa PDF — application UI.
 * Screens: home (tools + my files) → tool screens (merge, split, organize, compress, sign/fill,
 * convert, protect) → result sheet ; viewer ; settings ; suggest a feature.
 */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG;
  const { t } = window.I18n;
  const E = window.Engine;
  const S = window.Settings;
  const app = document.getElementById('app');
  const APP_VERSION = '1.1.0';

  /* ------------------------------------------------------------------ */
  /* Helpers                                                              */
  /* ------------------------------------------------------------------ */

  const ICONS = {
    doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    more: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    rotate: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
    send: '<path d="M4 12 20 4l-6 16-3-7z"/><path d="m11 13 9-9"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.8"/>',
    install: '<path d="M12 3v12M7 10l5 5 5-5"/><rect x="4" y="17" width="16" height="4" rx="1"/>',
    merge: '<rect x="3" y="3" width="7.5" height="10" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="10" rx="1.5"/><path d="M6.75 13v1.5a3 3 0 0 0 3 3h4.5a3 3 0 0 0 3-3V13M12 17.5V21"/>',
    split: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
    organize: '<path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4"/>',
    compress: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
    sign: '<path d="M3 20c2.5-.5 3.5-3.5 5.5-3.5S10 19 12 19s3-2.5 5-2.5"/><path d="m14.5 4.5 4 4L10 17l-4.5.5.5-4.5z"/>',
    text: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    convert: '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    zoomIn: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/>',
    zoomOut: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11h6"/>',
    handle: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    mark: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/>',
    resize: '<path d="M14 20h6v-6M20 20l-8-8M10 4H4v6M4 4l8 8"/>',
    reverse: '<path d="M7 20V4M3 16l4 4 4-4M17 4v16M13 8l4-4 4 4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    book: '<path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>'
  };
  const icon = (name, cls) => `<svg class="i ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => [...(root || document).querySelectorAll(sel)];
  const appName = () => CFG.appName[window.I18n.lang] || CFG.appName.en;
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const dpr = () => Math.min(window.devicePixelRatio || 1, 3);

  // Object URLs created for the current screen; revoked on every screen change.
  let urls = [];
  const blobUrl = (b) => { const u = URL.createObjectURL(b); urls.push(u); return u; };
  const freeUrls = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; };

  function formatDate(ts) {
    try { return '\u2068' + new Intl.DateTimeFormat(window.I18n.locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(ts) + '\u2069'; }
    catch (e) { return new Date(ts).toLocaleString(); }
  }
  // Sizes and dates are wrapped in Unicode isolates so "2 KB" never turns into "KB 2" inside Arabic text.
  const iso = (s) => '\u2066' + s + '\u2069';
  function formatSize(bytes) {
    if (bytes < 1024) return iso(bytes + ' B');
    if (bytes < 1024 * 1024) return iso(Math.max(1, Math.round(bytes / 1024)) + ' KB');
    return iso((bytes / 1024 / 1024).toFixed(1) + ' MB');
  }
  const baseName = (name) => String(name || 'document').replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'document';
  /** Saved records are PDFs unless they carry another kind (Word, Excel, text… opened in the reader). */
  const isPdfRec = (r) => !r.kind || r.kind === 'pdf';

  /** Name shown on screen: without ".pdf" (the red PDF badge already says it; the extension flips around in Arabic). */
  const shown = (name) => String(name || '').replace(/\.(pdf|docx|docm|xlsx|xlsm|xls|ods|csv|tsv|txt|md|json|xml|html?)$/i, '');
  const pdfName = (base) => baseName(base) + '.pdf';
  const withSuffix = (name, key, extra) => pdfName(`${baseName(name)} (${t('suffix.' + key)}${extra ? ' ' + extra : ''})`);
  function todayText() {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    return window.I18n.lang === 'en' && /US/.test(navigator.language || '')
      ? `${p(d.getMonth() + 1)}/${p(d.getDate())}/${d.getFullYear()}`
      : `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  /* ------------------------------------------------------------------ */
  /* Overlays: toast, loading, sheet, dialogs                             */
  /* ------------------------------------------------------------------ */

  let toastTimer = null;
  function toast(msg) {
    let el = $('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.remove(), 3000);
  }

  let loadingEl = null;
  function loading(on, msg) {
    if (on) {
      if (!loadingEl) {
        loadingEl = document.createElement('div'); loadingEl.className = 'loading';
        loadingEl.innerHTML = '<div class="box"><div class="spinner"></div><div class="lmsg"></div><div class="progress hidden"><i></i></div></div>';
        document.body.appendChild(loadingEl);
      }
      $('.lmsg', loadingEl).textContent = msg || t('processing');
    } else if (loadingEl) { loadingEl.remove(); loadingEl = null; }
  }
  function progress(p) {
    if (!loadingEl) return;
    const bar = $('.progress', loadingEl);
    bar.classList.remove('hidden');
    $('i', bar).style.width = Math.round(Math.max(0, Math.min(1, p)) * 100) + '%';
  }

  function overlay(html, cls) {
    const bd = document.createElement('div');
    bd.className = 'backdrop ' + (cls || '');
    bd.innerHTML = html;
    document.body.appendChild(bd);
    return bd;
  }

  /** Bottom sheet with rows: [{icon,label,danger,onClick}] */
  function sheet(title, rows) {
    return new Promise((resolve) => {
      const bd = overlay(`<div class="sheet" role="dialog" aria-modal="true">
        <div class="grip"></div>${title ? `<h3>${esc(title)}</h3>` : ''}
        ${rows.map((r, i) => `<button class="row ${r.danger ? 'danger' : ''}" data-i="${i}">${icon(r.icon)}<span>${esc(r.label)}</span></button>`).join('')}
      </div>`);
      const close = (val) => { bd.remove(); resolve(val); };
      bd.addEventListener('click', (e) => {
        const b = e.target.closest('[data-i]');
        if (b) { const r = rows[+b.dataset.i]; close(r); if (r.onClick) r.onClick(); }
        else if (e.target === bd) close(null);
      });
    });
  }

  function confirmDialog(message, okLabel, danger) {
    return new Promise((resolve) => {
      const bd = overlay(`<div class="dialog" role="alertdialog" aria-modal="true">
        <p>${esc(message)}</p>
        <div class="btns"><button class="btn" data-a="no">${esc(t('cancel'))}</button>
        <button class="btn ${danger ? 'danger' : 'primary'}" data-a="yes">${esc(okLabel || t('done'))}</button></div></div>`, 'dialog-wrap');
      bd.addEventListener('click', (e) => {
        const a = e.target.closest('[data-a]');
        if (a || e.target === bd) { bd.remove(); resolve(!!a && a.dataset.a === 'yes'); }
      });
      $('[data-a="yes"]', bd).focus();
    });
  }

  function promptDialog(label, value, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      const field = opts.multiline
        ? `<textarea id="dlg-in" rows="3" maxlength="400" dir="auto">${esc(value)}</textarea>`
        : `<input id="dlg-in" maxlength="${opts.max || 120}" value="${esc(value)}" autocomplete="off" dir="auto" ${opts.password ? 'type="password"' : ''}>`;
      const bd = overlay(`<form class="dialog" role="dialog" aria-modal="true">
        <p><label for="dlg-in">${esc(label)}</label></p>${field}${opts.extra || ''}
        <div class="btns"><button type="button" class="btn" data-a="no">${esc(t('cancel'))}</button>
        <button type="submit" class="btn primary">${esc(opts.ok || t('save'))}</button></div></form>`, 'dialog-wrap');
      const input = $('#dlg-in', bd);
      setTimeout(() => { input.focus(); if (input.select && !opts.password) input.select(); }, 30);
      if (opts.onMount) opts.onMount(bd);
      $('form', bd).addEventListener('submit', (e) => { e.preventDefault(); const v = opts.password ? input.value : input.value.trim(); bd.remove(); resolve(v || null); });
      bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-a="no"]')) { bd.remove(); resolve(null); } });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Files                                                                */
  /* ------------------------------------------------------------------ */

  function pickFiles(opts) {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      if (opts.accept) input.accept = opts.accept;
      if (opts.multiple) input.multiple = true;
      input.className = 'visually-hidden';
      document.body.appendChild(input);
      let done = false;
      const finish = (files) => { if (done) return; done = true; input.remove(); resolve(files); };
      input.addEventListener('change', () => finish([...(input.files || [])]));
      input.addEventListener('cancel', () => finish([]));
      input.click();
    });
  }
  const PDF_ACCEPT = 'application/pdf,.pdf';
  const IMG_ACCEPT = 'image/*';

  /**
   * Reads a PDF (File/Blob) and asks for its password when needed.
   * → { name, bytes (unencrypted), pages, encrypted, needed, size, id? } or null if cancelled / unreadable.
   */
  async function readPdf(blob, name, id) {
    if (blob.name && !E.isPdf(blob)) { toast(t('notPdf')); return null; }
    loading(true, t('reading'));
    await nextFrame();
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let pw = null;
    for (;;) {
      try {
        const r = await E.open(bytes, pw);
        loading(false);
        return { name: name || blob.name || 'document.pdf', bytes: r.bytes, pages: r.pages, encrypted: r.encrypted, needed: !!r.needed, size: blob.size, id };
      } catch (err) {
        loading(false);
        if (err.code === 'password' || err.code === 'badPassword') {
          if (err.code === 'badPassword') toast(t('badPassword'));
          pw = await passwordPrompt(t('passwordNeeded'));
          if (pw == null) return null;
          loading(true, t('reading'));
          continue;
        }
        console.warn(err);
        toast(t('damaged'));
        return null;
      }
    }
  }

  function passwordPrompt(label) {
    return promptDialog(label, '', {
      password: true, ok: t('done'),
      extra: `<label class="user-none" style="display:flex;gap:8px;align-items:center;margin:-6px 2px 14px;font-size:14px;color:var(--muted)">
        <input type="checkbox" id="dlg-show" style="width:auto;margin:0"> ${esc(t('showPassword'))}</label>`,
      onMount: (bd) => { $('#dlg-show', bd).onchange = (e) => { $('#dlg-in', bd).type = e.target.checked ? 'text' : 'password'; }; }
    });
  }

  /** Asks for one PDF: from the device, or one of "My files". */
  async function choosePdf() {
    const recent = (await window.Store.all()).filter(isPdfRec).slice(0, 5);
    let pick = 'device';
    if (recent.length) {
      const r = await sheet(t('openPdf'), [{ icon: 'folder', label: t('addFiles'), v: 'device' },
        ...recent.map((x) => ({ icon: 'doc', label: shown(x.name), v: x.id }))]);
      if (!r) return null;
      pick = r.v;
    }
    if (pick === 'device') {
      const [file] = await pickFiles({ accept: PDF_ACCEPT });
      return file ? readPdf(file) : null;
    }
    const rec = await window.Store.get(pick);
    return rec ? readPdf(rec.blob, rec.name, rec.id) : null;
  }

  /** Page-1 thumbnail (JPEG blob) of PDF bytes. */
  async function makeThumb(bytes) {
    try {
      const pdf = await E.view(bytes);
      const c = await E.render(pdf, 0, { width: 180 });
      pdf.destroy();
      return await E.toBlob(c, 'image/jpeg', 0.8);
    } catch (e) { return null; }
  }

  /** Saves output PDF bytes in "My files". → record */
  async function saveRecord(bytes, name, pages) {
    const rec = { id: window.uid(), name, size: bytes.length, pages, created: Date.now(), blob: new Blob([bytes], { type: 'application/pdf' }), thumb: await makeThumb(bytes) };
    try { await window.Store.put(rec); await window.Store.trim(CFG.maxSavedFiles || 60); } catch (e) { console.warn(e); }
    return rec;
  }

  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  function canShareFiles(files) {
    try { return !!(navigator.canShare && navigator.canShare({ files })); } catch (e) { return false; }
  }
  async function shareFiles(files) {
    try { await navigator.share({ files, title: files.length === 1 ? files[0].name : appName() }); return true; }
    catch (err) { if (err && err.name !== 'AbortError') toast(t('errorGeneric')); return false; }
  }

  /* ------------------------------------------------------------------ */
  /* Result sheet                                                         */
  /* ------------------------------------------------------------------ */

  /**
   * Shows what a tool produced.
   * outputs: [{ name, bytes, pages }] for PDFs (saved in My files), or [{ name, blob }] for images.
   */
  async function deliver(outputs, opts) {
    opts = opts || {};
    const isPdf = outputs.every((o) => o.bytes);
    let recs = [];
    if (isPdf) {
      loading(true, t('saving'));
      for (const o of outputs.slice(0, 20)) recs.push(await saveRecord(o.bytes, o.name, o.pages));
      loading(false);
    }
    const files = outputs.map((o) => new File([o.bytes || o.blob], o.name, { type: o.bytes ? 'application/pdf' : o.blob.type }));
    const one = files.length === 1;
    const share = canShareFiles(files);
    let body;
    if (one && isPdf) {
      body = `<div class="export-file"><div class="pdf-badge">PDF</div><div><strong>${esc(shown(files[0].name))}</strong>
          <span>${esc(t('pages', outputs[0].pages))} · ${formatSize(files[0].size)}</span></div></div>
        ${opts.note ? `<p class="note" dir="auto" style="padding:0 2px 12px">${esc(opts.note)}</p>` : ''}
        <div class="saved-note">${icon('check')}${esc(t('savedToFiles'))}</div>
        <div class="btns">
          <button class="btn" data-a="preview">${icon('eye')}${esc(t('preview'))}</button>
          ${share ? `<button class="btn" data-a="share">${icon('share')}${esc(t('share'))}</button>` : ''}
          <button class="btn primary" data-a="download">${icon('download')}${esc(t('download'))}</button>
        </div>
        <div class="btns"><button class="btn" data-a="tools">${icon('grid')}${esc(t('otherTools'))}</button></div>`;
    } else if (one) {
      const u = URL.createObjectURL(files[0]);
      body = `<img class="result-img" alt="" src="${u}">
        <div class="export-file" style="margin-bottom:14px"><div class="pdf-badge" style="background:var(--primary)">${esc(files[0].name.split('.').pop().toUpperCase())}</div>
          <div><strong>${esc(files[0].name)}</strong><span>${formatSize(files[0].size)}</span></div></div>
        <div class="btns">${share ? `<button class="btn" data-a="share">${icon('share')}${esc(t('share'))}</button>` : ''}
          <button class="btn primary" data-a="download">${icon('download')}${esc(t('download'))}</button></div>`;
    } else {
      const total = files.reduce((s, f) => s + f.size, 0);
      body = `<ul class="result-list">${files.slice(0, 6).map((f) => `<li>${esc(f.name)} · ${formatSize(f.size)}</li>`).join('')}
          ${files.length > 6 ? `<li>…</li>` : ''}</ul>
        ${isPdf ? `<div class="saved-note">${icon('check')}${esc(t('savedToFiles'))}</div>` : ''}
        <div class="btns">${share ? `<button class="btn" data-a="share">${icon('share')}${esc(t('shareAll'))}</button>` : ''}
          <button class="btn primary" data-a="zip">${icon('download')}${esc(t('downloadZip'))}</button></div>
        <p class="note" style="padding:10px 2px 0">${formatSize(total)}</p>`;
    }
    const bd = overlay(`<div class="sheet" role="dialog" aria-modal="true"><div class="grip"></div>
      <h3>${esc(one ? t('ready') : t('filesReady', files.length))}</h3>${body}</div>`);
    bd.addEventListener('click', async (e) => {
      if (e.target === bd) return bd.remove();
      const a = e.target.closest('[data-a]');
      if (!a) return;
      const act = a.dataset.a;
      if (act === 'download') downloadBlob(files[0], files[0].name);
      if (act === 'share') await shareFiles(files);
      if (act === 'zip') {
        loading(true);
        await nextFrame();
        const parts = [];
        for (const f of files) parts.push({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) });
        loading(false);
        downloadBlob(window.Zip.zip(parts), baseName(opts.zipName || appName()) + '.zip');
      }
      if (act === 'preview' && recs[0]) { bd.remove(); go({ name: 'viewer', id: recs[0].id }); }
      if (act === 'tools' && recs[0]) { bd.remove(); toolsSheet(recs[0]); }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Routing (hardware back button aware)                                 */
  /* ------------------------------------------------------------------ */

  const state = { job: null, installPrompt: null, temp: null };

  function go(route, replace) {
    try { history[replace ? 'replaceState' : 'pushState'](route, ''); } catch (e) { /* sandboxed */ }
    show(route);
  }
  window.addEventListener('popstate', (e) => {
    $$('.backdrop').forEach((b) => b.remove());
    show(e.state || { name: 'home' });
  });
  function back() {
    if (history.state && history.state.name !== 'home' && history.length > 1) history.back();
    else go({ name: 'home' }, true);
  }

  let cleanup = null;
  function endJob() {
    const j = state.job;
    if (!j) return;
    if (j.pdf) try { j.pdf.destroy(); } catch (e) { /* ignore */ }
    (j.urls || []).forEach((u) => URL.revokeObjectURL(u));
    state.job = null;
  }

  async function show(route) {
    freeUrls();
    if (cleanup) { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
    window.scrollTo(0, 0);
    app.onclick = null;
    if (route.name === 'tool') {
      if (!state.job || state.job.tool !== route.tool) return go({ name: 'home' }, true);
      return TOOLS[route.tool].render();
    }
    endJob();
    if (route.name === 'viewer') return renderViewer(route);
    if (route.name === 'doc') return renderDoc(route);
    if (route.name === 'settings') return renderSettings();
    if (route.name === 'feedback') return renderFeedback();
    return renderHome();
  }

  /* ------------------------------------------------------------------ */
  /* Home                                                                 */
  /* ------------------------------------------------------------------ */

  const TOOL_LIST = [
    { id: 'merge', icon: 'merge' }, { id: 'split', icon: 'split' },
    { id: 'organize', icon: 'organize' }, { id: 'compress', icon: 'compress' },
    { id: 'sign', icon: 'sign', warm: true }, { id: 'fill', icon: 'text', warm: true },
    { id: 'convert', icon: 'convert' }, { id: 'protect', icon: 'lock' }
  ];

  /** Link to the Android app's GDPR privacy options (only inside the installed Android app). */
  function consentLink() {
    const ads = CFG.ads || {};
    let inApp = false;
    try {
      if (document.referrer.startsWith('android-app://')) localStorage.setItem('waraqapdf.inAndroidApp', '1');
      inApp = localStorage.getItem('waraqapdf.inAndroidApp') === '1';
    } catch (e) { /* storage unavailable */ }
    if (!ads.androidConsentLink || !ads.androidPackage || !inApp) return '';
    return `intent://privacy#Intent;scheme=${ads.androidScheme || 'waraqapdf'};package=${ads.androidPackage};end`;
  }

  async function renderHome() {
    consentLink();
    const files = await window.Store.all();
    const persistent = window.Store.isPersistent();
    app.innerHTML = `<section class="screen" data-screen="home">
      <header class="topbar">
        <div class="brand"><div class="brand-mark">${icon('doc')}</div>
          <div><h1>${esc(appName())}</h1><small>${esc(CFG.tagline[window.I18n.lang] || CFG.tagline.en)}</small></div></div>
        ${state.installPrompt ? `<button class="icon-btn" data-act="install" aria-label="${esc(t('install'))}" title="${esc(t('install'))}">${icon('install')}</button>` : ''}
        ${moreApps().length ? `<button class="icon-btn" data-act="apps" aria-label="${esc(t('moreApps'))}" title="${esc(t('moreApps'))}">${icon('grid')}</button>` : ''}
        <button class="icon-btn" data-act="suggest" aria-label="${esc(t('suggest'))}" title="${esc(t('suggest'))}">${icon('idea')}</button>
        <button class="icon-btn" data-act="settings" aria-label="${esc(t('settings'))}" title="${esc(t('settings'))}">${icon('settings')}</button>
      </header>
      ${persistent ? '' : `<div class="banner">${esc(t('storageWarning'))}</div>`}
      <main class="content">
        <button class="reader-card" data-act="open">
          <span class="tool-ic">${icon('book')}</span>
          <span><strong>${esc(t('readerTitle'))}</strong><small>${esc(t('readerDesc'))}</small></span>
          <span class="fmt-badges" aria-hidden="true"><i class="b-pdf">PDF</i><i class="b-doc">DOCX</i><i class="b-xls">XLSX</i></span>
        </button>
        <h2 class="section-title">${esc(t('tools'))}</h2>
        <div class="tool-grid">${TOOL_LIST.map((x) => `
          <button class="tool-card" data-tool="${x.id}">
            <span class="tool-ic ${x.warm ? 'warm' : ''}">${icon(x.icon)}</span>
            <strong>${esc(t('toolNames.' + x.id))}</strong><small>${esc(t('toolDescs.' + x.id))}</small>
          </button>`).join('')}</div>
        <h2 class="section-title" style="margin-top:22px">${esc(t('myFiles'))}</h2>
        ${files.length ? `<div class="doc-list">${files.map((f) => `
          <div class="file-row">
            <button class="doc-card" data-file="${esc(f.id)}">
              ${!isPdfRec(f) ? `<div class="doc-thumb kind-ph kind-${esc(f.kind)}">${esc(window.Docs.badge(f))}</div>`
                : f.thumb ? `<img class="doc-thumb" alt="" src="${blobUrl(f.thumb)}">` : '<div class="doc-thumb pdf-ph">PDF</div>'}
              <div class="doc-meta"><strong>${esc(shown(f.name))}</strong><span>${isPdfRec(f) ? esc(t('pages', f.pages)) + ' · ' : ''}${formatSize(f.size)} · ${esc(formatDate(f.updated))}</span></div>
            </button>
            <button class="icon-btn row-del" data-del="${esc(f.id)}" aria-label="${esc(t('deleteFile'))}" title="${esc(t('deleteFile'))}">${icon('trash')}</button>
          </div>`).join('')}</div>`
        : `<div class="empty" style="padding-top:20px"><div class="art">${icon('doc')}</div><h2>${esc(t('emptyFilesTitle'))}</h2><p>${esc(t('emptyFilesBody'))}</p>
            <div class="privacy-pill">${icon('lock')}${esc(t('privacyNote'))}</div></div>`}
      </main>
      <footer class="actionbar"><div class="inner">
        <button class="btn primary" data-act="open">${icon('folder')}${esc(t('openFile'))}</button>
      </div></footer>
    </section>`;
    app.onclick = async (e) => {
      const del = e.target.closest('[data-del]');
      if (del) {
        const f = files.find((x) => x.id === del.dataset.del);
        if (f && await confirmDialog(`${t('confirmDeleteFile')}\n«${f.name}»`, t('delete'), true)) {
          await window.Store.remove(f.id); toast(t('deleted')); renderHome();
        }
        return;
      }
      const fe = e.target.closest('[data-file]');
      if (fe) {
        const f = files.find((x) => x.id === fe.dataset.file);
        return go({ name: f && !isPdfRec(f) ? 'doc' : 'viewer', id: fe.dataset.file });
      }
      const tool = e.target.closest('[data-tool]');
      if (tool) return startTool(tool.dataset.tool);
      const a = e.target.closest('[data-act]');
      if (!a) return;
      const act = a.dataset.act;
      if (act === 'settings') return go({ name: 'settings' });
      if (act === 'suggest') return go({ name: 'feedback' });
      if (act === 'apps') return appsSheet();
      if (act === 'open') return openFromDevice();
      if (act === 'install' && state.installPrompt) { state.installPrompt.prompt(); state.installPrompt = null; renderHome(); }
    };
  }

  /** "Open a file": PDF → viewer, Word/Excel/text → reader, photos → images to PDF. */
  async function openFromDevice() {
    const files = await pickFiles({ accept: window.Docs.ACCEPT + ',' + IMG_ACCEPT, multiple: true });
    if (files.length) openFiles(files);
  }

  /** Files from the picker, "Share to" or "Open with". */
  async function openFiles(files) {
    files = (files || []).filter(Boolean);
    if (!files.length) return;
    const kinds = await Promise.all(files.map(sniffKind));
    if (files.length > 1 && kinds.every((k) => k === 'pdf' || k === 'image')) {
      return startTool(kinds.every((k) => k === 'image') ? 'imagesToPdf' : 'merge', null, files);
    }
    const file = files[0], kind = kinds[0];
    if (kind === 'pdf') return openPdfFile(file);
    if (kind === 'image') return startTool('imagesToPdf', null, [file]);
    if (kind === 'unsupported') return toast(t('unsupportedDoc'));
    if (kind === 'unknown') return toast(t('unknownFile'));
    return openDocFile(file, kind);
  }

  /** Kind from name/type, or from the first bytes when the name says nothing. */
  async function sniffKind(file) {
    let kind = window.Docs.kindOf(file);
    if (kind !== 'unknown') return kind;
    try {
      const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
      const str = String.fromCharCode(...head);
      if (str.startsWith('%PDF')) return 'pdf';
      if (str.startsWith('PK')) return 'docx';
    } catch (e) { /* unreadable */ }
    return kind;
  }

  async function openPdfFile(file) {
    if (!E.isPdf(file)) file = new File([file], pdfName(file.name || 'document'), { type: 'application/pdf' });
    const inp = await readPdf(file);
    if (!inp) return;
    if (inp.needed) { state.temp = inp; return go({ name: 'viewer', temp: true }); }
    const all = await window.Store.all();
    const same = all.find((r) => isPdfRec(r) && r.name === inp.name && r.size === file.size);
    if (same) { await window.Store.put(same); return go({ name: 'viewer', id: same.id }); }
    loading(true, t('reading'));
    const rec = { id: window.uid(), name: inp.name, size: file.size, pages: inp.pages, created: Date.now(), blob: file.slice(0, file.size, 'application/pdf'), thumb: await makeThumb(inp.bytes) };
    try { await window.Store.put(rec); await window.Store.trim(CFG.maxSavedFiles || 60); } catch (e) { console.warn(e); }
    loading(false);
    go({ name: 'viewer', id: rec.id });
  }

  /** Word / Excel / text: kept in My files and opened in the reader. */
  async function openDocFile(file, kind) {
    const name = file.name || 'document';
    const all = await window.Store.all();
    const same = all.find((r) => r.kind === kind && r.name === name && r.size === file.size);
    if (same) { await window.Store.put(same); return go({ name: 'doc', id: same.id }); }
    const rec = { id: window.uid(), kind, name, size: file.size, pages: 0, created: Date.now(), blob: file.slice(0, file.size, file.type || 'application/octet-stream') };
    try { await window.Store.put(rec); await window.Store.trim(CFG.maxSavedFiles || 60); }
    catch (e) { console.warn(e); state.tempDoc = rec; return go({ name: 'doc', temp: true }); }
    go({ name: 'doc', id: rec.id });
  }

  /** Sheet of tools to apply to a saved file (from the viewer or a result). */
  function toolsSheet(rec) {
    const ids = ['merge', 'split', 'organize', 'compress', 'sign', 'fill', 'toImages', 'protect'];
    const ic = { toImages: 'image' };
    sheet(t('chooseTool'), ids.map((id) => ({
      icon: ic[id] || (TOOL_LIST.find((x) => x.id === id) || {}).icon || 'doc',
      label: t('toolNames.' + id),
      onClick: () => startTool(id, rec)
    })));
  }

  /* ------------------------------------------------------------------ */
  /* Tool start                                                           */
  /* ------------------------------------------------------------------ */

  async function startTool(id, rec, given) {
    if (id === 'convert') {
      return sheet(t('toolNames.convert'), [
        { icon: 'image', label: t('toolNames.toImages'), onClick: () => startTool('toImages', rec) },
        { icon: 'doc', label: t('toolNames.imagesToPdf'), onClick: () => startTool('imagesToPdf') }
      ]);
    }
    if (id === 'merge' || id === 'imagesToPdf') {
      const job = { tool: 'merge', images: id === 'imagesToPdf', items: [], urls: [], pageSize: S.get('imagePageSize', CFG.defaultImagePageSize) };
      if (rec) {
        const inp = await readPdf(rec.blob, rec.name, rec.id);
        if (!inp) return;
        await addMergeInput(job, inp);
      }
      const files = given || await pickFiles({ accept: job.images ? IMG_ACCEPT : PDF_ACCEPT + ',' + IMG_ACCEPT, multiple: true });
      await addMergeFiles(job, files);
      if (!job.items.length) { endJobObj(job); return; }
      endJob(); state.job = job;
      return go({ name: 'tool', tool: 'merge' });
    }
    const input = rec ? await readPdf(rec.blob, rec.name, rec.id) : await choosePdf();
    if (!input) return;
    endJob();
    state.job = { tool: id, input, urls: [] };
    go({ name: 'tool', tool: id });
  }
  function endJobObj(job) { (job.urls || []).forEach((u) => URL.revokeObjectURL(u)); }

  /** Shared: PDF.js document of the current job's input. */
  async function jobPdf() {
    const j = state.job;
    if (!j.pdf) j.pdf = await E.view(j.input.bytes);
    if (!j.sizes) j.sizes = await E.pageSizes(j.pdf);
    return j.pdf;
  }

  /* ------------------------------------------------------------------ */
  /* Lazy page thumbnails                                                 */
  /* ------------------------------------------------------------------ */

  /** Renders canvases in `root` ([data-pi] elements) when they scroll into view, one at a time. */
  function lazyThumbs(root, pdf, width) {
    const queue = [];
    let busy = false;
    let alive = true;
    async function pump() {
      if (busy || !alive) return;
      const c = queue.shift();
      if (!c) return;
      busy = true;
      try { await E.render(pdf, +c.dataset.pi, { width: width * dpr(), canvas: c }); c.dataset.done = '1'; }
      catch (e) { /* page could not render: keep blank */ }
      busy = false;
      pump();
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting && !en.target.dataset.done && !queue.includes(en.target)) { queue.push(en.target); }
      });
      queue.sort((a, b) => a.dataset.pi - b.dataset.pi);
      pump();
    }, { rootMargin: '400px' });
    $$('canvas[data-pi]', root).forEach((c) => io.observe(c));
    return () => { alive = false; io.disconnect(); };
  }

  /** CSS for a page canvas inside a 1:1.3 tile, with an extra rotation (organize). */
  function tileCanvasStyle(size, rot) {
    const W = 1, H = 1.3;
    const s0 = Math.min(W / size.w, H / size.h);
    const side = rot % 180 !== 0;
    const s1 = side ? Math.min(W / size.h, H / size.w) : s0;
    return `width:${(size.w * s0 / W) * 100}%;height:${(size.h * s0 / H) * 100}%;transform:rotate(${rot}deg) scale(${s1 / s0})`;
  }

  /* ------------------------------------------------------------------ */
  /* Drag to reorder (touch + mouse)                                      */
  /* ------------------------------------------------------------------ */

  /**
   * Makes children of `container` matching `item` reorderable. Touch: long-press (or the `handle`
   * element, immediately). Mouse: drag. onEnd(keys) gets the new order of data-key values.
   */
  function sortable(container, opts) {
    let st = null;
    const blockTouch = (e) => { if (st && st.active) e.preventDefault(); };
    document.addEventListener('touchmove', blockTouch, { passive: false });
    container.addEventListener('contextmenu', (e) => { if (e.target.closest(opts.item)) e.preventDefault(); });

    function begin() {
      const r = st.el.getBoundingClientRect();
      st.active = true;
      st.ghost = st.el.cloneNode(true);
      st.ghost.classList.add('drag-ghost');
      Object.assign(st.ghost.style, { width: r.width + 'px', height: r.height + 'px', left: r.left + 'px', top: r.top + 'px' });
      st.dx = st.x - r.left; st.dy = st.y - r.top;
      document.body.appendChild(st.ghost);
      st.el.classList.add('dragging');
      if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) { /* ignore */ }
      st.scroller = setInterval(() => {
        if (!st) return;
        const m = 70;
        if (st.y < m) window.scrollBy(0, -10); else if (st.y > innerHeight - m) window.scrollBy(0, 10);
      }, 16);
    }
    function move(x, y) {
      st.x = x; st.y = y;
      st.ghost.style.left = (x - st.dx) + 'px';
      st.ghost.style.top = (y - st.dy) + 'px';
      const under = document.elementFromPoint(x, y);
      const target = under && under.closest(opts.item);
      if (!target || target === st.el || target.parentElement !== container) return;
      const items = $$(opts.item, container);
      const from = items.indexOf(st.el), to = items.indexOf(target);
      if (from < to) target.after(st.el); else target.before(st.el);
    }
    function finish(cancelled) {
      if (!st) return;
      clearTimeout(st.timer);
      clearInterval(st.scroller);
      const was = st.active;
      if (st.ghost) st.ghost.remove();
      st.el.classList.remove('dragging');
      st = null;
      if (was && !cancelled) opts.onEnd($$(opts.item, container).map((el) => el.dataset.key));
      if (was) { const stop = (e) => { e.stopPropagation(); e.preventDefault(); }; window.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', stop, true), 50); }
    }
    container.addEventListener('pointerdown', (e) => {
      const el = e.target.closest(opts.item);
      if (!el || e.button > 0) return;
      const onHandle = opts.handle && e.target.closest(opts.handle);
      if (opts.handle && !onHandle && !opts.longPress) return;
      if (e.target.closest('button') && !onHandle) return;
      st = { el, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, active: false, mouse: e.pointerType === 'mouse', id: e.pointerId };
      if (onHandle) { e.preventDefault(); begin(); }
      else if (!st.mouse) st.timer = setTimeout(() => { if (st && !st.active) begin(); }, 380);
    });
    window.addEventListener('pointermove', (e) => {
      if (!st || e.pointerId !== st.id) return;
      if (!st.active) {
        const d = Math.hypot(e.clientX - st.x0, e.clientY - st.y0);
        if (st.mouse && d > 6) begin();
        else if (!st.mouse && d > 10) { clearTimeout(st.timer); st = null; return; }
        else return;
      }
      move(e.clientX, e.clientY);
    });
    window.addEventListener('pointerup', (e) => { if (st && e.pointerId === st.id) finish(false); });
    window.addEventListener('pointercancel', (e) => { if (st && e.pointerId === st.id) finish(!st.active); });
    return () => document.removeEventListener('touchmove', blockTouch);
  }

  /* ------------------------------------------------------------------ */
  /* Common screen parts                                                  */
  /* ------------------------------------------------------------------ */

  function toolHeader(title, extra) {
    return `<header class="topbar">
        <button class="icon-btn" data-act="back" aria-label="${esc(t('back'))}">${icon('back', 'flip-rtl')}</button>
        <h1>${esc(title)}</h1>${extra || ''}
      </header>`;
  }
  function fileHead(inp, extra) {
    return `<div class="card"><div class="file-head"><div class="pdf-badge">PDF</div><div><strong>${esc(shown(inp.name))}</strong>
      <span>${esc(t('pages', inp.pages))} · ${formatSize(inp.bytes.length)}${extra ? ' · ' + esc(extra) : ''}</span></div></div></div>`;
  }
  const previewBtn = () => `<button class="icon-btn" data-act="preview" aria-label="${esc(t('preview'))}" title="${esc(t('preview'))}">${icon('eye')}</button>`;
  function previewInput() {
    state.temp = state.job.input;
    go({ name: 'viewer', temp: true });
  }

  /* ------------------------------------------------------------------ */
  /* Merge / images to PDF                                                */
  /* ------------------------------------------------------------------ */

  async function addMergeInput(job, inp) {
    const item = { key: window.uid(), kind: 'pdf', name: inp.name, bytes: inp.bytes, pages: inp.pages, size: inp.bytes.length };
    const th = await makeThumb(inp.bytes);
    if (th) { item.thumb = URL.createObjectURL(th); job.urls.push(item.thumb); }
    job.items.push(item);
  }
  async function addMergeFiles(job, files) {
    for (const f of files) {
      if (E.isPdf(f) && !job.images) {
        const inp = await readPdf(f);
        if (inp) await addMergeInput(job, inp);
      } else if (E.isImage(f)) {
        const u = URL.createObjectURL(f); job.urls.push(u);
        job.items.push({ key: window.uid(), kind: 'image', name: f.name || t('image'), file: f, thumb: u, size: f.size });
      } else toast(job.images ? t('errorImage') : t('notPdf'));
    }
  }

  const TOOLS = {};

  TOOLS.merge = {
    render() {
      const j = state.job;
      const hasImg = j.items.some((x) => x.kind === 'image');
      const min = j.images ? 1 : 2;
      app.innerHTML = `<section class="screen" data-screen="merge">
        ${toolHeader(t(j.images ? 'toolNames.imagesToPdf' : 'toolNames.merge'))}
        <main class="content">
          <p class="hint-line">${icon('info')}<span>${esc(t('dragHint'))}</span></p>
          <div class="merge-list">${j.items.map((it, i) => `
            <div class="merge-item" data-key="${it.key}">
              <span class="num">${i + 1}</span>
              ${it.thumb ? `<img alt="" src="${esc(it.thumb)}">` : '<span class="ph"></span>'}
              <div class="meta"><strong>${esc(shown(it.name))}</strong><span>${it.kind === 'pdf' ? 'PDF · ' + esc(t('pages', it.pages)) : esc(t('image'))} · ${formatSize(it.size)}</span></div>
              <button class="icon-btn" data-rm="${it.key}" aria-label="${esc(t('delete'))}">${icon('close')}</button>
              <span class="icon-btn drag-handle" aria-hidden="true">${icon('handle')}</span>
            </div>`).join('')}</div>
          <button class="add-row" data-act="add">${icon('plus')}${esc(j.images ? t('addImages') : t('addFiles'))}</button>
          ${hasImg ? `<div class="card" style="margin-top:16px"><h3>${esc(t('pageSize'))}</h3>
            <div class="seg" data-key="pageSize">${['a4', 'letter', 'fit'].map((v) => `<button data-v="${v}" aria-pressed="${j.pageSize === v}">${esc(t('sizes.' + v))}</button>`).join('')}</div></div>` : ''}
        </main>
        <footer class="actionbar"><div class="inner">
          <button class="btn primary" data-act="run" ${j.items.length < min ? 'disabled' : ''}>${icon(j.images ? 'doc' : 'merge')}${esc(j.images ? t('makePdfBtn', j.items.length) : t('mergeBtn', j.items.length))}</button>
        </div></footer>
      </section>`;
      cleanup = sortable($('.merge-list'), {
        item: '.merge-item', handle: '.drag-handle', longPress: true,
        onEnd: (keys) => { j.items.sort((a, b) => keys.indexOf(a.key) - keys.indexOf(b.key)); TOOLS.merge.render(); }
      });
      app.onclick = async (e) => {
        const rm = e.target.closest('[data-rm]');
        if (rm) { j.items = j.items.filter((x) => x.key !== rm.dataset.rm); return TOOLS.merge.render(); }
        const sb = e.target.closest('.seg button');
        if (sb) { j.pageSize = sb.dataset.v; S.set('imagePageSize', j.pageSize); return TOOLS.merge.render(); }
        const a = e.target.closest('[data-act]');
        if (!a) return;
        if (a.dataset.act === 'back') return back();
        if (a.dataset.act === 'add') {
          const files = await pickFiles({ accept: j.images ? IMG_ACCEPT : PDF_ACCEPT + ',' + IMG_ACCEPT, multiple: true });
          await addMergeFiles(j, files);
          return TOOLS.merge.render();
        }
        if (a.dataset.act === 'run') {
          if (j.items.length < min) return toast(t(j.images ? 'needOne' : 'needTwo'));
          loading(true, t('saving'));
          await nextFrame();
          try {
            const first = j.items[0];
            const name = j.images ? pdfName(`${t('suffix.images')} ${stamp()}`) : withSuffix(first.name, 'merged');
            const bytes = await E.merge(j.items.map((x) => (x.kind === 'pdf' ? { kind: 'pdf', bytes: x.bytes } : { kind: 'image', file: x.file })),
              { pageSize: j.pageSize, title: baseName(name) }, progress);
            const pages = j.items.reduce((s, x) => s + (x.kind === 'pdf' ? x.pages : 1), 0);
            loading(false);
            deliver([{ name, bytes, pages }]);
          } catch (err) { console.error(err); loading(false); toast(err.code === 'image' ? t('errorImage') : t('errorGeneric')); }
        }
      };
    }
  };
  function stamp() {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}.${p(d.getMinutes())}`;
  }

  /* ------------------------------------------------------------------ */
  /* Split / extract                                                      */
  /* ------------------------------------------------------------------ */

  TOOLS.split = {
    async render() {
      const j = state.job;
      if (!j.mode) { j.mode = 'select'; j.sel = new Set(); j.ranges = ''; }
      const pdf = await jobPdf();
      if (state.job !== j) return;
      const n = j.input.pages;
      const groups = j.mode === 'ranges' ? E.parseRanges(j.ranges, n) : null;
      const groupOf = new Map();
      if (groups) groups.forEach((g, gi) => g.forEach((p) => { if (!groupOf.has(p)) groupOf.set(p, gi); }));
      let label, ok;
      if (j.mode === 'select') { label = t('extractBtn', j.sel.size); ok = j.sel.size > 0; }
      else if (j.mode === 'each') { label = t('splitBtn', n); ok = n > 1; }
      else { label = groups ? t('splitBtn', groups.length) : t('splitBtn', 0); ok = !!groups; }
      const hint = j.mode === 'select' ? t('selectHint') : j.mode === 'each' ? t('eachHint', n) : t('rangesHint');
      app.innerHTML = `<section class="screen" data-screen="split">
        ${toolHeader(t('toolNames.split'), previewBtn())}
        <main class="content">
          ${fileHead(j.input)}
          <div class="seg inline" data-key="mode">${['select', 'each', 'ranges'].map((m) => `<button data-v="${m}" aria-pressed="${j.mode === m}">${esc(t('splitModes.' + m))}</button>`).join('')}</div>
          <p class="hint-line">${icon('info')}<span>${esc(hint)}</span></p>
          ${j.mode === 'ranges' ? `<input class="ranges-input ${j.ranges && !groups ? 'bad' : ''}" id="ranges" inputmode="text" placeholder="1-3, 5, 8-${n}" value="${esc(j.ranges)}" autocomplete="off">` : ''}
          ${j.mode === 'select' ? `<div style="display:flex;justify-content:flex-end;margin:-4px 0 10px"><button class="btn small" data-act="all">${esc(j.sel.size === n ? t('selectNone') : t('selectAll'))}</button></div>` : ''}
          <div class="ptiles">${j.sizes.map((sz, i) => `
            <div class="ptile ${j.mode === 'select' ? 'selectable' : ''} ${j.mode === 'select' && j.sel.has(i) ? 'on' : ''} ${groupOf.has(i) ? (groupOf.get(i) % 2 ? 'group-b' : 'group-a') : ''}" data-p="${i}">
              ${j.mode === 'select' ? `<span class="tick">${icon('check')}</span>` : ''}
              <div class="pimg"><canvas data-pi="${i}" style="${tileCanvasStyle(sz, 0)}"></canvas></div>
              <span class="pn">${i + 1}</span>
            </div>`).join('')}</div>
        </main>
        <footer class="actionbar"><div class="inner">
          <button class="btn primary" data-act="run" ${ok ? '' : 'disabled'}>${icon('split')}${esc(label)}</button>
        </div></footer>
      </section>`;
      cleanup = lazyThumbs(app, pdf, 150);
      const ri = $('#ranges');
      if (ri) {
        ri.oninput = () => {
          j.ranges = ri.value;
          const g = E.parseRanges(j.ranges, n);
          ri.classList.toggle('bad', !!j.ranges && !g);
          const btn = $('[data-act="run"]');
          btn.disabled = !g;
          btn.lastChild.textContent = t('splitBtn', g ? g.length : 0);
          const go2 = new Map(); if (g) g.forEach((gr, gi) => gr.forEach((p) => { if (!go2.has(p)) go2.set(p, gi); }));
          $$('.ptile').forEach((el) => { const p = +el.dataset.p; el.classList.toggle('group-a', go2.has(p) && go2.get(p) % 2 === 0); el.classList.toggle('group-b', go2.has(p) && go2.get(p) % 2 === 1); });
        };
        if (j.focusRanges) { ri.focus(); j.focusRanges = false; }
      }
      app.onclick = async (e) => {
        const sb = e.target.closest('.seg button');
        if (sb) { j.mode = sb.dataset.v; j.focusRanges = j.mode === 'ranges'; return TOOLS.split.render(); }
        const tile = e.target.closest('.ptile');
        if (tile && j.mode === 'select') {
          const p = +tile.dataset.p;
          if (j.sel.has(p)) j.sel.delete(p); else j.sel.add(p);
          tile.classList.toggle('on', j.sel.has(p));
          const btn = $('[data-act="run"]');
          btn.disabled = !j.sel.size; btn.lastChild.textContent = t('extractBtn', j.sel.size);
          $('[data-act="all"]').textContent = j.sel.size === n ? t('selectNone') : t('selectAll');
          return;
        }
        const a = e.target.closest('[data-act]');
        if (!a) return;
        if (a.dataset.act === 'back') return back();
        if (a.dataset.act === 'preview') return previewInput();
        if (a.dataset.act === 'all') { j.sel = j.sel.size === n ? new Set() : new Set([...Array(n).keys()]); return TOOLS.split.render(); }
        if (a.dataset.act === 'run') {
          let parts;
          if (j.mode === 'select') parts = [[...j.sel].sort((x, y) => x - y)];
          else if (j.mode === 'each') parts = [...Array(n).keys()].map((i) => [i]);
          else parts = E.parseRanges(j.ranges, n);
          if (!parts || !parts.length) return toast(t('rangesInvalid'));
          loading(true, t('saving'));
          await nextFrame();
          try {
            const outs = [];
            for (let k = 0; k < parts.length; k++) {
              const g = parts[k];
              const label = g.length === 1 ? String(g[0] + 1) : `${g[0] + 1}-${g[g.length - 1] + 1}`;
              const name = j.mode === 'select' ? withSuffix(j.input.name, 'extract', label.length < 12 ? label : '') : withSuffix(j.input.name, 'part', label);
              outs.push({ name, pages: g.length, bytes: await E.rebuild(j.input.bytes, g.map((index) => ({ index }))) });
              progress((k + 1) / parts.length);
            }
            loading(false);
            deliver(outs, { zipName: baseName(j.input.name) });
          } catch (err) { console.error(err); loading(false); toast(t('errorGeneric')); }
        }
      };
    }
  };

  /* ------------------------------------------------------------------ */
  /* Organize: reorder, rotate, delete                                    */
  /* ------------------------------------------------------------------ */

  TOOLS.organize = {
    async render() {
      const j = state.job;
      const pdf = await jobPdf();
      if (state.job !== j) return;
      if (!j.order) j.order = j.sizes.map((_, i) => ({ key: 'p' + i, index: i, rotate: 0 }));
      app.innerHTML = `<section class="screen" data-screen="organize">
        ${toolHeader(t('toolNames.organize'), `${previewBtn()}<button class="icon-btn" data-act="menu" aria-label="${esc(t('more'))}">${icon('more')}</button>`)}
        <main class="content">
          ${fileHead(j.input)}
          <p class="hint-line">${icon('info')}<span>${esc(t('organizeHint'))}</span></p>
          <div class="ptiles user-none">${j.order.map((o, i) => `
            <div class="ptile" data-key="${o.key}">
              <div class="pimg"><canvas data-pi="${o.index}" style="${tileCanvasStyle(j.sizes[o.index], o.rotate)}"></canvas></div>
              <span class="pn">${i + 1}</span>
              <div class="tile-btns">
                <button class="icon-btn" data-rot="${o.key}" aria-label="${esc(t('rotate'))}" title="${esc(t('rotate'))}">${icon('rotate')}</button>
                <button class="icon-btn" data-del="${o.key}" aria-label="${esc(t('deletePage'))}" title="${esc(t('deletePage'))}">${icon('trash')}</button>
              </div>
            </div>`).join('')}</div>
        </main>
        <footer class="actionbar"><div class="inner">
          <button class="btn primary" data-act="run">${icon('check')}${esc(t('save'))} · ${esc(t('pages', j.order.length))}</button>
        </div></footer>
      </section>`;
      const stopThumbs = lazyThumbs(app, pdf, 150);
      const stopSort = sortable($('.ptiles'), {
        item: '.ptile', longPress: true,
        onEnd: (keys) => { j.order.sort((a, b) => keys.indexOf(a.key) - keys.indexOf(b.key)); keep(); TOOLS.organize.render(); }
      });
      cleanup = () => { stopThumbs(); stopSort(); };
      // Re-rendering keeps finished thumbnails: copy them across.
      const keep = () => {
        j.cache = new Map();
        $$('canvas[data-pi]').forEach((c) => { if (c.dataset.done) j.cache.set(c.dataset.pi, c); });
      };
      if (j.cache) {
        $$('canvas[data-pi]').forEach((c) => {
          const old = j.cache.get(c.dataset.pi);
          if (old) { c.width = old.width; c.height = old.height; c.getContext('2d').drawImage(old, 0, 0); c.dataset.done = '1'; }
        });
        j.cache = null;
      }
      app.onclick = async (e) => {
        const rot = e.target.closest('[data-rot]');
        if (rot) {
          const o = j.order.find((x) => x.key === rot.dataset.rot);
          o.rotate = (o.rotate + 90) % 360;
          const c = rot.closest('.ptile').querySelector('canvas');
          c.style.cssText = tileCanvasStyle(j.sizes[o.index], o.rotate);
          return;
        }
        const del = e.target.closest('[data-del]');
        if (del) {
          if (j.order.length <= 1) return toast(t('noPagesLeft'));
          j.order = j.order.filter((x) => x.key !== del.dataset.del);
          keep();
          return TOOLS.organize.render();
        }
        const a = e.target.closest('[data-act]');
        if (!a) return;
        if (a.dataset.act === 'back') return back();
        if (a.dataset.act === 'preview') return previewInput();
        if (a.dataset.act === 'menu') {
          return sheet('', [
            { icon: 'rotate', label: t('rotateAll'), onClick: () => { j.order.forEach((o) => { o.rotate = (o.rotate + 90) % 360; }); keep(); TOOLS.organize.render(); } },
            { icon: 'reverse', label: t('reverse'), onClick: () => { j.order.reverse(); keep(); TOOLS.organize.render(); } }
          ]);
        }
        if (a.dataset.act === 'run') {
          loading(true, t('saving'));
          await nextFrame();
          try {
            const bytes = await E.rebuild(j.input.bytes, j.order.map((o) => ({ index: o.index, rotate: o.rotate })));
            loading(false);
            deliver([{ name: withSuffix(j.input.name, 'organized'), bytes, pages: j.order.length }]);
          } catch (err) { console.error(err); loading(false); toast(t('errorGeneric')); }
        }
      };
    }
  };

  /* ------------------------------------------------------------------ */
  /* Compress                                                             */
  /* ------------------------------------------------------------------ */

  TOOLS.compress = {
    render() {
      const j = state.job;
      if (!j.level) j.level = S.get('compressLevel', CFG.defaultCompression);
      app.innerHTML = `<section class="screen" data-screen="compress">
        ${toolHeader(t('toolNames.compress'), previewBtn())}
        <main class="content">
          ${fileHead(j.input)}
          <div class="card" style="padding:8px">${['light', 'medium', 'strong'].map((l) => `
            <button class="choice" data-level="${l}" aria-pressed="${j.level === l}"><span class="dot"></span>
              <span><strong>${esc(t('compressLevels.' + l))}</strong><small>${esc(t('compressDescs.' + l))}</small></span></button>`).join('')}</div>
          <p class="hint-line">${icon('info')}<span>${esc(t('compressNote'))}</span></p>
        </main>
        <footer class="actionbar"><div class="inner">
          <button class="btn primary" data-act="run">${icon('compress')}${esc(t('compressBtn'))}</button>
        </div></footer>
      </section>`;
      app.onclick = async (e) => {
        const lv = e.target.closest('[data-level]');
        if (lv) { j.level = lv.dataset.level; return TOOLS.compress.render(); }
        const a = e.target.closest('[data-act]');
        if (!a) return;
        if (a.dataset.act === 'back') return back();
        if (a.dataset.act === 'preview') return previewInput();
        if (a.dataset.act === 'run') {
          loading(true, t('compressing'));
          await nextFrame();
          try {
            const before = j.input.encrypted ? j.input.size : j.input.bytes.length;
            const r = await E.compress(j.input.bytes, j.level, progress);
            loading(false);
            if (!r.smaller || r.bytes.length > before * 0.97) {
              await confirmDialog(t('alreadySmall'), t('done'));
              return;
            }
            const pct = Math.round((1 - r.bytes.length / before) * 100);
            deliver([{ name: withSuffix(j.input.name, 'compressed'), bytes: r.bytes, pages: j.input.pages }],
              { note: t('sizeChange', formatSize(before), formatSize(r.bytes.length), pct) });
          } catch (err) { console.error(err); loading(false); toast(t('errorGeneric')); }
        }
      };
    }
  };

  /* ------------------------------------------------------------------ */
  /* Sign + text/date (same page editor)                                  */
  /* ------------------------------------------------------------------ */

  const INKS = { black: '#111827', blue: '#1D3FB8' };

  function dataUrlBytes(u) {
    const b = atob(u.split(',')[1]);
    const a = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return a;
  }

  /** Text → PNG data URL rendered by the browser (correct Arabic shaping and mixed directions). */
  function textStamp(text, color) {
    const px = 72, lh = 1.3, pad = 10;
    const font = `500 ${px}px system-ui, -apple-system, "Segoe UI", Roboto, "Noto Naskh Arabic", "Noto Sans Arabic", Tahoma, sans-serif`;
    const lines = String(text).split('\n');
    const c = document.createElement('canvas');
    let g = c.getContext('2d');
    g.font = font;
    const rtl = /^[^A-Za-z0-9]*[֐-ࣿ]/.test(text);
    const w = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width), px * 0.4)) + pad * 2;
    const h = Math.ceil(lines.length * px * lh) + pad * 2;
    c.width = w; c.height = h;
    g = c.getContext('2d');
    g.font = font; g.fillStyle = color; g.textBaseline = 'middle';
    g.direction = rtl ? 'rtl' : 'ltr';
    g.textAlign = rtl ? 'right' : 'left';
    lines.forEach((l, i) => g.fillText(l, rtl ? w - pad : pad, pad + (i + 0.5) * px * lh));
    return { url: c.toDataURL('image/png'), w, h, lines: lines.length, px, lh, pad };
  }

  function markStamp(kind, color) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.strokeStyle = color; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    if (kind === 'check') { g.moveTo(18, 68); g.lineTo(50, 102); g.lineTo(110, 24); }
    else { g.moveTo(24, 24); g.lineTo(104, 104); g.moveTo(104, 24); g.lineTo(24, 104); }
    g.stroke();
    return { url: c.toDataURL('image/png'), w: 128, h: 128 };
  }

  function signatures() { return S.get('signatures', []); }

  /** Signature pad (draw with the finger). Resolves with a trimmed PNG data URL, or null. */
  function signaturePad() {
    return new Promise((resolve) => {
      let ink = S.get('ink', 'black');
      const bd = overlay(`<div class="sheet" role="dialog" aria-modal="true"><div class="grip"></div>
        <h3>${esc(t('newSignature'))}</h3>
        <div class="pad-wrap"><canvas></canvas><div class="pad-line"></div><div class="pad-ph">${esc(t('drawHere'))}</div></div>
        <div class="swatches"><span style="color:var(--muted);font-size:14px">${esc(t('ink'))}</span>
          ${Object.keys(INKS).map((k) => `<button class="swatch" data-ink="${k}" style="background:${INKS[k]}" aria-label="${esc(t('inks.' + k))}" aria-pressed="${ink === k}"></button>`).join('')}
          <span style="flex:1"></span><button class="btn small" data-a="clear">${esc(t('clear'))}</button></div>
        <div class="btns"><button class="btn" data-a="no">${esc(t('cancel'))}</button>
          <button class="btn primary" data-a="ok">${icon('check')}${esc(t('save'))}</button></div></div>`);
      const canvas = $('canvas', bd);
      const ph = $('.pad-ph', bd);
      const k = dpr() * 1.5;
      const fit = () => { const r = canvas.getBoundingClientRect(); canvas.width = Math.round(r.width * k); canvas.height = Math.round(r.height * k); };
      fit();
      const g = canvas.getContext('2d');
      let strokes = [], cur = null;
      const redraw = () => {
        g.clearRect(0, 0, canvas.width, canvas.height);
        g.strokeStyle = INKS[ink]; g.fillStyle = INKS[ink]; g.lineCap = 'round'; g.lineJoin = 'round';
        for (const s of strokes) {
          g.lineWidth = 3.2 * k;
          if (s.length === 1) { g.beginPath(); g.arc(s[0].x, s[0].y, 1.8 * k, 0, 7); g.fill(); continue; }
          g.beginPath(); g.moveTo(s[0].x, s[0].y);
          for (let i = 1; i < s.length - 1; i++) {
            const mx = (s[i].x + s[i + 1].x) / 2, my = (s[i].y + s[i + 1].y) / 2;
            g.quadraticCurveTo(s[i].x, s[i].y, mx, my);
          }
          const l = s[s.length - 1]; g.lineTo(l.x, l.y); g.stroke();
        }
        ph.style.display = strokes.length ? 'none' : '';
      };
      const pt = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }; };
      canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); cur = [pt(e)]; strokes.push(cur); redraw(); });
      canvas.addEventListener('pointermove', (e) => {
        if (!cur) return;
        const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        for (const ev of evs) cur.push(pt(ev));
        redraw();
      });
      const up = () => { cur = null; };
      canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
      const close = (v) => { bd.remove(); resolve(v); };
      bd.addEventListener('click', (e) => {
        if (e.target === bd) return close(null);
        const sw = e.target.closest('[data-ink]');
        if (sw) { ink = sw.dataset.ink; S.set('ink', ink); $$('[data-ink]', bd).forEach((b) => b.setAttribute('aria-pressed', b === sw)); redraw(); return; }
        const a = e.target.closest('[data-a]');
        if (!a) return;
        if (a.dataset.a === 'no') return close(null);
        if (a.dataset.a === 'clear') { strokes = []; redraw(); return; }
        if (a.dataset.a === 'ok') {
          if (!strokes.length) return toast(t('emptySignature'));
          close(trimCanvas(canvas));
        }
      });
    });
  }

  /** Crops transparent margins, returns PNG data URL (max 1200 px wide). */
  function trimCanvas(c) {
    const g = c.getContext('2d');
    const { data, width, height } = g.getImageData(0, 0, c.width, c.height);
    let x0 = width, y0 = height, x1 = -1, y1 = -1;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) return null;
    const p = 6;
    x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(width - 1, x1 + p); y1 = Math.min(height - 1, y1 + p);
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const k = Math.min(1, 1200 / w);
    const out = document.createElement('canvas');
    out.width = Math.round(w * k); out.height = Math.round(h * k);
    out.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, out.width, out.height);
    return out.toDataURL('image/png');
  }

  /** Signature picker: saved signatures + "New signature". Resolves with a data URL or null. */
  async function chooseSignature() {
    if (!signatures().length) {
      const s = await signaturePad();
      if (s) S.set('signatures', [s, ...signatures()].slice(0, 4));
      return s;
    }
    return new Promise((resolve) => {
      const render = () => `<div class="grip"></div><h3>${esc(t('mySignatures'))}</h3>
        <div class="sig-list">${signatures().map((s, i) => `<div class="sig-item">
          <button class="sig-pick" data-pick="${i}"><img alt="${esc(t('signature'))}" src="${s}"></button>
          <button class="icon-btn row-del" data-rmsig="${i}" aria-label="${esc(t('delete'))}">${icon('trash')}</button></div>`).join('')}</div>
        <button class="row" data-a="new">${icon('plus')}<span>${esc(t('newSignature'))}</span></button>`;
      const bd = overlay(`<div class="sheet" role="dialog" aria-modal="true">${render()}</div>`);
      bd.addEventListener('click', async (e) => {
        if (e.target === bd) { bd.remove(); return resolve(null); }
        const p = e.target.closest('[data-pick]');
        if (p) { bd.remove(); return resolve(signatures()[+p.dataset.pick]); }
        const rm = e.target.closest('[data-rmsig]');
        if (rm) {
          const list = signatures(); list.splice(+rm.dataset.rmsig, 1); S.set('signatures', list);
          if (!list.length) { bd.remove(); return resolve(chooseSignature()); }
          $('.sheet', bd).innerHTML = render(); return;
        }
        if (e.target.closest('[data-a="new"]')) {
          bd.remove();
          const s = await signaturePad();
          if (s) S.set('signatures', [s, ...signatures()].slice(0, 4));
          resolve(s);
        }
      });
    });
  }

  /** Text dialog with colour choice. Resolves { text, color } or null. */
  function textDialog(value, color) {
    let col = color || S.get('textColor', 'black');
    return promptDialog(t('enterText'), value || '', {
      multiline: true, ok: t('done'),
      extra: `<div class="swatches"><span style="color:var(--muted);font-size:14px">${esc(t('textColor'))}</span>
        ${Object.keys(INKS).map((k) => `<button type="button" class="swatch" data-ink="${k}" style="background:${INKS[k]}" aria-label="${esc(t('inks.' + k))}" aria-pressed="${col === k}"></button>`).join('')}</div>`,
      onMount: (bd) => bd.addEventListener('click', (e) => {
        const sw = e.target.closest('[data-ink]');
        if (sw) { col = sw.dataset.ink; S.set('textColor', col); $$('[data-ink]', bd).forEach((b) => b.setAttribute('aria-pressed', b === sw)); }
      })
    }).then((v) => (v ? { text: v, color: col } : null));
  }

  function makeSigner(kind) {
    const T = {
      async render() {
        const j = state.job;
        if (!j.items) { j.items = []; j.page = 0; j.zoom = 1; j.sel = null; }
        const pdf = await jobPdf();
        if (state.job !== j) return;
        const n = j.input.pages;
        const tools = kind === 'sign'
          ? [['sig', 'sign', t('signature')], ['text', 'text', t('text')], ['date', 'calendar', t('date')], ['mark', 'mark', t('mark')]]
          : [['text', 'text', t('text')], ['date', 'calendar', t('date')], ['mark', 'mark', t('mark')], ['sig', 'sign', t('signature')]];
        app.innerHTML = `<section class="screen signer" data-screen="${kind}">
          ${toolHeader(t('toolNames.' + kind), `<button class="icon-btn" data-act="zoom" aria-label="${esc(t('zoom'))}" title="${esc(t('zoom'))}">${icon(j.zoom > 1 ? 'zoomOut' : 'zoomIn')}</button>`)}
          <p class="hint-line" style="margin:0 16px 6px">${icon('info')}<span>${esc(t(kind === 'sign' ? 'signHint' : 'fillHint'))}</span></p>
          <div class="stage2 ${j.zoom > 1 ? 'zoomed' : ''}"><div class="sheet-page"><canvas></canvas><div class="stamps"></div></div></div>
          ${n > 1 ? `<div class="pagebar">
            <button class="icon-btn" data-act="prev" aria-label="${esc(t('previous'))}" ${j.page ? '' : 'disabled'}>${icon('left', 'flip-rtl')}</button>
            <span>${esc(t('pageOf', j.page + 1, n))}</span>
            <button class="icon-btn" data-act="next" aria-label="${esc(t('next'))}" ${j.page < n - 1 ? '' : 'disabled'}>${icon('right', 'flip-rtl')}</button></div>` : ''}
          <div class="signtools">${tools.map(([id, ic, label]) => `<button class="tool" data-add="${id}">${icon(ic)}<span>${esc(label)}</span></button>`).join('')}</div>
          <footer class="actionbar"><div class="inner">
            <button class="btn primary" data-act="run">${icon('check')}${esc(t('save'))}</button>
          </div></footer>
        </section>`;
        const stage = $('.stage2'), pageEl = $('.sheet-page'), canvas = $('canvas', pageEl);
        const size = j.sizes[j.page];
        const fitW = stage.clientWidth - 24, fitH = stage.clientHeight - 24;
        const k = Math.min(fitW / size.w, fitH / size.h) * j.zoom;
        const W = Math.max(50, Math.floor(size.w * k)), H = Math.max(50, Math.floor(size.h * k));
        pageEl.style.width = W + 'px'; pageEl.style.height = H + 'px';
        j.view = { W, H, size };
        E.render(pdf, j.page, { width: Math.min(W * dpr(), 2600), canvas }).catch(() => {});
        T.drawStamps();
        T.bind(stage);
      },

      drawStamps() {
        const j = state.job;
        const layer = $('.stamps');
        if (!layer) return;
        layer.innerHTML = j.items.filter((it) => it.page === j.page).map((it) => `
          <div class="stamp ${j.sel === it.id ? 'sel' : ''}" data-id="${it.id}" style="left:${it.u * 100}%;top:${it.v * 100}%;width:${it.w * 100}%;height:${it.h * 100}%">
            <img alt="" src="${it.url}">
            <span class="st-del" data-rmid="${it.id}" role="button" aria-label="${esc(t('removeItem'))}">${icon('close')}</span>
            <span class="st-size" data-size="${it.id}" role="button" aria-label="${esc(t('resize'))}">${icon('resize')}</span>
          </div>`).join('');
      },

      /** Adds a stamp centred in the visible part of the page. wPt/hPt = size in PDF points. */
      add(st, wPt, hPt, extra) {
        const j = state.job;
        const { size } = j.view;
        const stage = $('.stage2'), pr = $('.sheet-page').getBoundingClientRect(), sr = stage.getBoundingClientRect();
        let w = wPt / size.w, h = hPt / size.h;
        if (w > 0.9) { h *= 0.9 / w; w = 0.9; }
        const cx = ((Math.max(pr.left, sr.left) + Math.min(pr.right, sr.right)) / 2 - pr.left) / pr.width;
        const cy = ((Math.max(pr.top, sr.top) + Math.min(pr.bottom, sr.bottom)) / 2 - pr.top) / pr.height;
        let u = clamp(cx - w / 2, 0, 1 - w), v = clamp(cy - h / 2, 0, 1 - h);
        // Don't drop a new stamp exactly on top of another one: move it down a little.
        for (let tries = 0; tries < 12 && j.items.some((o) => o.page === j.page && Math.abs(o.u + o.w / 2 - u - w / 2) < (o.w + w) / 2 && Math.abs(o.v + o.h / 2 - v - h / 2) < (o.h + h) / 2 + 0.005); tries++) {
          v = v + h + 0.02 > 1 - h ? 0.02 : v + h + 0.02;
        }
        const it = Object.assign({ id: window.uid(), page: j.page, url: st.url, u, v, w, h }, extra || {});
        j.items.push(it);
        j.sel = it.id;
        T.drawStamps();
      },

      async addKind(what) {
        const j = state.job;
        if (what === 'sig') {
          const url = await chooseSignature();
          if (!url) return;
          const img = new Image(); img.src = url; await img.decode();
          const wPt = j.view.size.w * 0.32;
          T.add({ url }, wPt, wPt * img.height / img.width, { kind: 'sig' });
        } else if (what === 'text' || what === 'date') {
          const r = what === 'date' ? await promptDialog(t('date'), todayText(), { ok: t('done') }).then((v) => (v ? { text: v, color: S.get('textColor', 'black') } : null))
            : await textDialog('', null);
          if (!r) return;
          const st = textStamp(r.text, INKS[r.color] || INKS.black);
          const pt = 12;                                    // ≈ 12 pt text
          const hPt = st.h * pt / st.px;
          T.add(st, hPt * st.w / st.h, hPt, { kind: 'text', text: r.text, color: r.color, lines: st.lines });
        } else if (what === 'mark') {
          const r = await sheet(t('mark'), [{ icon: 'check', label: t('check'), v: 'check' }, { icon: 'close', label: t('cross'), v: 'cross' }]);
          if (!r) return;
          const st = markStamp(r.v, INKS[S.get('textColor', 'black')]);
          T.add(st, 18, 18, { kind: 'mark' });
        }
      },

      bind(stage) {
        const j = state.job;
        let drag = null;
        const layer = $('.stamps');
        layer.addEventListener('pointerdown', (e) => {
          const el = e.target.closest('.stamp');
          if (!el) return;
          const it = j.items.find((x) => x.id === el.dataset.id);
          if (!it) return;
          e.preventDefault();
          if (e.target.closest('[data-rmid]')) {
            j.items = j.items.filter((x) => x !== it); j.sel = null; T.drawStamps(); return;
          }
          const wasSel = j.sel === it.id;
          if (!wasSel) { j.sel = it.id; $$('.stamp').forEach((s) => s.classList.toggle('sel', s === el)); }
          el.setPointerCapture(e.pointerId);
          drag = { it, el, x: e.clientX, y: e.clientY, u: it.u, v: it.v, w: it.w, h: it.h, resize: !!e.target.closest('[data-size]'), moved: false, wasSel };
        });
        layer.addEventListener('pointermove', (e) => {
          if (!drag) return;
          const { W, H } = j.view;
          const dx = (e.clientX - drag.x) / W, dy = (e.clientY - drag.y) / H;
          if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 3) drag.moved = true;
          const it = drag.it;
          if (drag.resize) {
            const ratio = drag.h / drag.w;
            let w = clamp(drag.w + dx, 0.03, 1 - drag.u);
            let h = w * ratio;
            if (drag.v + h > 1) { h = 1 - drag.v; w = h / ratio; }
            it.w = w; it.h = h;
            drag.el.style.width = w * 100 + '%'; drag.el.style.height = h * 100 + '%';
          } else {
            it.u = clamp(drag.u + dx, 0, 1 - it.w); it.v = clamp(drag.v + dy, 0, 1 - it.h);
            drag.el.style.left = it.u * 100 + '%'; drag.el.style.top = it.v * 100 + '%';
          }
        });
        const end = async () => {
          if (!drag) return;
          const d = drag; drag = null;
          if (!d.moved && d.wasSel && !d.resize && d.it.kind === 'text') {
            const r = await textDialog(d.it.text, d.it.color);
            if (!r) return;
            const st = textStamp(r.text, INKS[r.color] || INKS.black);
            const perLine = d.it.h / (d.it.lines || 1);     // keep the same text size
            d.it.h = Math.min(0.9, perLine * st.lines);
            d.it.w = d.it.h * (st.w / st.h) * j.view.size.h / j.view.size.w;
            if (d.it.w > 1) { d.it.h /= d.it.w; d.it.w = 1; }
            d.it.u = clamp(d.it.u, 0, 1 - d.it.w); d.it.v = clamp(d.it.v, 0, 1 - d.it.h);
            Object.assign(d.it, { url: st.url, text: r.text, color: r.color, lines: st.lines });
            T.drawStamps();
          }
        };
        layer.addEventListener('pointerup', end);
        layer.addEventListener('pointercancel', end);
        stage.addEventListener('pointerdown', (e) => {
          if (!e.target.closest('.stamp') && j.sel) { j.sel = null; $$('.stamp').forEach((s) => s.classList.remove('sel')); }
        });
        app.onclick = async (e) => {
          const add = e.target.closest('[data-add]');
          if (add) return T.addKind(add.dataset.add);
          const a = e.target.closest('[data-act]');
          if (!a) return;
          const act = a.dataset.act;
          if (act === 'back') return back();
          if (act === 'prev' && j.page > 0) { j.page--; j.sel = null; return T.render(); }
          if (act === 'next' && j.page < j.input.pages - 1) { j.page++; j.sel = null; return T.render(); }
          if (act === 'zoom') { j.zoom = j.zoom > 1 ? 1 : 2; return T.render(); }
          if (act === 'run') {
            if (!j.items.length) return toast(t('noItems'));
            loading(true, t('saving'));
            await nextFrame();
            try {
              const bytes = await E.stamp(j.input.bytes, j.items.map((it) => ({ page: it.page, u: it.u, v: it.v, w: it.w, h: it.h, png: dataUrlBytes(it.url) })));
              loading(false);
              deliver([{ name: withSuffix(j.input.name, kind === 'sign' ? 'signed' : 'filled'), bytes, pages: j.input.pages }]);
            } catch (err) { console.error(err); loading(false); toast(t('errorGeneric')); }
          }
        };
      }
    };
    return T;
  }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  TOOLS.sign = makeSigner('sign');
  TOOLS.fill = makeSigner('fill');

  /* ------------------------------------------------------------------ */
  /* PDF → images                                                         */
  /* ------------------------------------------------------------------ */

  TOOLS.toImages = {
    render() {
      const j = state.job;
      if (!j.format) { j.format = S.get('imgFormat', 'jpg'); j.dpi = S.get('imgDpi', 150); j.which = 'all'; j.ranges = ''; }
      const n = j.input.pages;
      const seg = (key, items, cur) => `<div class="seg" data-key="${key}">${items.map(([v, l]) => `<button data-v="${v}" aria-pressed="${String(cur) === String(v)}">${esc(l)}</button>`).join('')}</div>`;
      app.innerHTML = `<section class="screen" data-screen="toImages">
        ${toolHeader(t('toolNames.toImages'), previewBtn())}
        <main class="content">
          ${fileHead(j.input)}
          <div class="card"><h3>${esc(t('format'))}</h3>${seg('format', [['jpg', 'JPG'], ['png', 'PNG']], j.format)}</div>
          <div class="card"><h3>${esc(t('quality'))}</h3>${seg('dpi', [[150, t('qualities.normal')], [300, t('qualities.high')]], j.dpi)}</div>
          ${n > 1 ? `<div class="card"><h3>${esc(t('pagesToConvert'))}</h3>${seg('which', [['all', t('allPages')], ['some', t('somePages')]], j.which)}
            ${j.which === 'some' ? `<div style="padding:0 6px 8px"><input class="ranges-input" id="ranges" placeholder="1-3, 5" value="${esc(j.ranges)}" autocomplete="off"></div>` : ''}</div>` : ''}
        </main>
        <footer class="actionbar"><div class="inner">
          <button class="btn primary" data-act="run">${icon('image')}${esc(t('convertBtn'))}</button>
        </div></footer>
      </section>`;
      const ri = $('#ranges');
      if (ri) ri.oninput = () => { j.ranges = ri.value; ri.classList.toggle('bad', !!j.ranges && !E.parseRanges(j.ranges, n)); };
      app.onclick = async (e) => {
        const sb = e.target.closest('.seg button');
        if (sb) {
          const key = sb.parentElement.dataset.key;
          j[key] = key === 'dpi' ? +sb.dataset.v : sb.dataset.v;
          if (key === 'format') S.set('imgFormat', j.format);
          if (key === 'dpi') S.set('imgDpi', j.dpi);
          return TOOLS.toImages.render();
        }
        const a = e.target.closest('[data-act]');
        if (!a) return;
        if (a.dataset.act === 'back') return back();
        if (a.dataset.act === 'preview') return previewInput();
        if (a.dataset.act === 'run') {
          let pages = null;
          if (j.which === 'some' && n > 1) {
            const g = E.parseRanges(j.ranges, n);
            if (!g) return toast(t('rangesInvalid'));
            pages = [...new Set(g.flat())];
          }
          loading(true, t('converting'));
          await nextFrame();
          try {
            const imgs = await E.toImages(j.input.bytes, { format: j.format, dpi: j.dpi, pages }, progress);
            loading(false);
            const b = baseName(j.input.name);
            const pad = String(n).length;
            deliver(imgs.map((im) => ({ name: `${b}-${String(im.index + 1).padStart(pad, '0')}.${j.format}`, blob: im.blob })), { zipName: `${b} (${t('suffix.images')})` });
          } catch (err) { console.error(err); loading(false); toast(t('errorGeneric')); }
        }
      };
    }
  };

  /* ------------------------------------------------------------------ */
  /* Password: lock / unlock                                              */
  /* ------------------------------------------------------------------ */

  TOOLS.protect = {
    render() {
      const j = state.job;
      const unlock = j.input.encrypted;
      app.innerHTML = `<section class="screen" data-screen="protect">
        ${toolHeader(t('toolNames.protect'), previewBtn())}
        <main class="content">
          ${fileHead(j.input)}
          ${unlock ? `<div class="card"><p class="note" style="padding:12px;font-size:15px;color:var(--text)">${icon('unlock')} ${esc(t('unlockIntro'))}</p></div>`
          : `<div class="card">
            <div class="field" style="padding-top:12px"><label for="pw1">${esc(t('password'))}</label>
              <div class="pw-wrap"><input id="pw1" type="password" autocomplete="new-password" maxlength="64">
              <button type="button" class="btn small" data-act="show">${esc(t('showPassword'))}</button></div></div>
            <div class="field"><label for="pw2">${esc(t('passwordConfirm'))}</label><input id="pw2" type="password" autocomplete="new-password" maxlength="64"></div>
            <p class="note">${esc(t('lockIntro'))}</p>
            <p class="note warn">${esc(t('forgetWarning'))}</p></div>`}
        </main>
        <footer class="actionbar"><div class="inner">
          <button class="btn primary" data-act="run">${icon(unlock ? 'unlock' : 'lock')}${esc(unlock ? t('unlockBtn') : t('lockBtn'))}</button>
        </div></footer>
      </section>`;
      app.onclick = async (e) => {
        const a = e.target.closest('[data-act]');
        if (!a) return;
        if (a.dataset.act === 'back') return back();
        if (a.dataset.act === 'preview') return previewInput();
        if (a.dataset.act === 'show') {
          const show = $('#pw1').type === 'password';
          $('#pw1').type = $('#pw2').type = show ? 'text' : 'password';
          return;
        }
        if (a.dataset.act === 'run') {
          if (unlock) {
            return deliver([{ name: withSuffix(j.input.name, 'unlocked'), bytes: j.input.bytes, pages: j.input.pages }]);
          }
          const p1 = $('#pw1').value, p2 = $('#pw2').value;
          if (p1.length < 4) { toast(t('passwordShort')); return $('#pw1').focus(); }
          if (p1 !== p2) { toast(t('passwordMismatch')); return $('#pw2').focus(); }
          loading(true, t('saving'));
          await nextFrame();
          try {
            const bytes = await E.lock(j.input.bytes, p1);
            loading(false);
            $('#pw1').value = $('#pw2').value = '';
            const name = withSuffix(j.input.name, 'locked');
            // A locked file cannot be previewed without its password: offer share/download only.
            deliver([{ name, bytes, pages: j.input.pages }]);
          } catch (err) { console.error(err); loading(false); toast(t('errorGeneric')); }
        }
      };
    }
  };

  /* ------------------------------------------------------------------ */
  /* Viewer                                                               */
  /* ------------------------------------------------------------------ */

  /** Search bar used by the PDF viewer and the document reader. */
  const searchBarHtml = () => `<div class="searchbar hidden" role="search">
      <input type="search" enterkeyhint="search" dir="auto" placeholder="${esc(t('searchPlaceholder'))}" aria-label="${esc(t('search'))}">
      <span class="scount" aria-live="polite"></span>
      <button class="icon-btn" data-act="sprev" aria-label="${esc(t('previous'))}">${icon('up')}</button>
      <button class="icon-btn" data-act="snext" aria-label="${esc(t('next'))}">${icon('down')}</button>
      <button class="icon-btn" data-act="sclose" aria-label="${esc(t('close'))}">${icon('close')}</button>
    </div>`;

  /** Lower case, no Arabic diacritics/tatweel, presentation forms folded (PDF text often uses them). */
  function normText(str) {
    return String(str || '').normalize('NFKC').toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640\u200c\u200d\u200e\u200f]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  }

  /** Wires the search bar: onQuery(q) → count, onGo(index) shows match `index`. */
  function wireSearch(root, onQuery, onGo, onClose) {
    const bar = $('.searchbar', root), input = $('input', bar), count = $('.scount', bar);
    let total = 0, cur = -1, timer = null, seq = 0;
    const label = () => { count.textContent = total ? `${cur + 1}/${total}` : (input.value.trim() ? t('noMatches') : ''); };
    const run = async () => {
      const q = input.value.trim(), my = ++seq;
      count.textContent = q ? '…' : '';
      const n = q ? await onQuery(q) : (await onQuery(''), 0);
      if (my !== seq) return;
      total = n || 0; cur = total ? 0 : -1;
      if (total) await onGo(cur);
      label();
    };
    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 350); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); if (total) step(1); else run(); } });
    const step = async (d) => { if (!total) return; cur = (cur + d + total) % total; await onGo(cur); label(); };
    return {
      open() { bar.classList.remove('hidden'); input.focus(); },
      close() { bar.classList.add('hidden'); input.value = ''; seq++; total = 0; cur = -1; label(); onQuery(''); if (onClose) onClose(); },
      act(act) { if (act === 'sprev') step(-1); else if (act === 'snext') step(1); else if (act === 'sclose') this.close(); else return false; return true; }
    };
  }

  async function renderViewer(route) {
    let rec = null, inp = null;
    if (route.temp) {
      inp = state.temp;
      if (!inp) return go({ name: 'home' }, true);
    } else {
      rec = await window.Store.get(route.id);
      if (!rec) return go({ name: 'home' }, true);
    }
    const name = rec ? rec.name : inp.name;
    app.innerHTML = `<section class="screen viewer" data-screen="viewer">
      <header class="topbar">
        <button class="icon-btn" data-act="back" aria-label="${esc(t('back'))}">${icon('back', 'flip-rtl')}</button>
        <h1 style="font-size:17px">${esc(shown(name))}</h1>
        <button class="icon-btn" data-act="search" aria-label="${esc(t('search'))}" title="${esc(t('search'))}">${icon('search')}</button>
        ${rec ? `<button class="icon-btn" data-act="tools" aria-label="${esc(t('useTool'))}" title="${esc(t('useTool'))}">${icon('grid')}</button>
        <button class="icon-btn" data-act="menu" aria-label="${esc(t('more'))}">${icon('more')}</button>` : ''}
      </header>
      ${searchBarHtml()}
      <div class="vscroll"><div class="vpages"></div></div>
      <div class="vctl">
        <button class="icon-btn" data-act="zout" aria-label="${esc(t('zoom'))} −">${icon('zoomOut')}</button>
        <span class="vcount">–</span>
        <button class="icon-btn" data-act="zin" aria-label="${esc(t('zoom'))} +">${icon('zoomIn')}</button>
      </div>
    </section>`;
    let bytes;
    if (rec) {
      bytes = new Uint8Array(await rec.blob.arrayBuffer());
      try { await E.open(bytes); } catch (err) {
        if (err.code === 'password' || err.code === 'badPassword') {
          const r = await readPdf(rec.blob, rec.name, rec.id);
          if (!r) return back();
          bytes = r.bytes;
        }
      }
    } else bytes = inp.bytes;
    let pdf;
    try { pdf = await E.view(bytes); } catch (err) { console.warn(err); toast(t('damaged')); return; }
    if (!$('[data-screen="viewer"]')) { pdf.destroy(); return; }
    const sizes = await E.pageSizes(pdf);
    const scroll = $('.vscroll'), wrap = $('.vpages');
    let zoom = 1;
    const ZOOMS = [1, 1.5, 2, 3];
    wrap.innerHTML = sizes.map((s, i) => `<div class="vpage" data-i="${i}" style="aspect-ratio:${s.w}/${s.h}"><canvas></canvas><span class="vnum">${i + 1}</span></div>`).join('');
    const layout = () => { wrap.style.width = (zoom * 100) + '%'; wrap.style.maxWidth = (zoom * 820) + 'px'; };
    layout();
    const rendered = new Map();
    let queue = [], busy = false;
    const pump = async () => {
      if (busy) return;
      const el = queue.shift();
      if (!el) return;
      busy = true;
      const i = +el.dataset.i, target = Math.min(Math.round(el.clientWidth * dpr()), 3000);
      if (rendered.get(i) !== target) {
        try { await E.render(pdf, i, { width: target, canvas: $('canvas', el) }); rendered.set(i, target); } catch (e) { /* keep blank */ }
      }
      busy = false;
      pump();
    };
    const visible = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const i = +en.target.dataset.i;
        if (en.isIntersecting) { visible.add(i); if (!queue.includes(en.target)) queue.push(en.target); }
        else {
          visible.delete(i);
          queue = queue.filter((x) => x !== en.target);
          const c = $('canvas', en.target);
          if (rendered.has(i) && Math.abs(i - [...visible][0]) > 3) { c.width = c.height = 0; rendered.delete(i); }
        }
      });
      queue.sort((a, b) => a.dataset.i - b.dataset.i);
      pump();
    }, { root: scroll, rootMargin: '600px 200px' });
    $$('.vpage', wrap).forEach((el) => io.observe(el));
    const count = $('.vcount');
    const onScroll = () => {
      const mid = scroll.scrollTop + scroll.clientHeight / 3;
      let cur = 0;
      for (const el of wrap.children) { if (el.offsetTop <= mid) cur = +el.dataset.i; else break; }
      count.textContent = `${cur + 1} / ${sizes.length}`;
    };
    scroll.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    const rezoom = (z) => {
      const ratio = scroll.scrollTop / Math.max(1, scroll.scrollHeight);
      zoom = z; layout();
      scroll.scrollTop = ratio * scroll.scrollHeight;
      queue = $$('.vpage', wrap).filter((el) => visible.has(+el.dataset.i));
      pump();
    };
    // Text search: page texts are read once, matches are highlighted over the page.
    const texts = [];
    let hits = [];
    const pageText = async (i) => {
      if (!texts[i]) {
        const page = await pdf.getPage(i + 1);
        const vp = page.getViewport({ scale: 1 });
        const tc = await page.getTextContent();
        texts[i] = { vp, items: tc.items.filter((it) => it.str).map((it) => ({ n: normText(it.str), it })) };
      }
      return texts[i];
    };
    const clearHl = () => $$('.hl-box', wrap).forEach((b) => b.remove());
    const search = wireSearch(app, async (q) => {
      clearHl(); hits = [];
      if (!q) return 0;
      const nq = normText(q), rq = [...nq].reverse().join('');
      let anyText = false;
      for (let i = 0; i < sizes.length; i++) {
        const pt = await pageText(i);
        if (pt.items.length) anyText = true;
        pt.items.forEach((x, k) => { if (x.n.includes(nq) || (rq !== nq && x.n.includes(rq))) hits.push({ page: i, k }); });
        if (!pt.items.some((x) => x.n.includes(nq)) && pt.items.map((x) => x.n).join(' ').includes(nq)) hits.push({ page: i, k: -1 });
      }
      if (!anyText) toast(t('noText'));
      return hits.length;
    }, async (idx) => {
      clearHl();
      const h = hits[idx], el = wrap.children[h.page], pt = texts[h.page];
      const box = (it, cur) => {
        const [x1, y1, x2, y2] = pt.vp.convertToViewportRectangle([it.transform[4], it.transform[5] - (it.height || 10) * 0.25, it.transform[4] + it.width, it.transform[5] + (it.height || 10) * 0.95]);
        const d = document.createElement('div');
        d.className = 'hl-box' + (cur ? ' cur' : '');
        d.style.left = (Math.min(x1, x2) / pt.vp.width * 100) + '%';
        d.style.top = (Math.min(y1, y2) / pt.vp.height * 100) + '%';
        d.style.width = (Math.abs(x2 - x1) / pt.vp.width * 100) + '%';
        d.style.height = (Math.abs(y2 - y1) / pt.vp.height * 100) + '%';
        el.appendChild(d);
        return d;
      };
      hits.filter((x) => x.page === h.page && x.k >= 0 && x !== h).forEach((x) => box(pt.items[x.k].it, false));
      const target = h.k >= 0 ? box(pt.items[h.k].it, true) : el;
      const r = target.getBoundingClientRect(), sr = scroll.getBoundingClientRect();
      scroll.scrollTop += r.top - sr.top - scroll.clientHeight / 3;
    }, clearHl);
    cleanup = () => { io.disconnect(); try { pdf.destroy(); } catch (e) { /* ignore */ } };
    app.onclick = async (e) => {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      const act = a.dataset.act;
      if (act === 'back') return back();
      if (act === 'search') return search.open();
      if (search.act(act)) return;
      if (act === 'zin') return rezoom(ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(zoom) + 1)]);
      if (act === 'zout') return rezoom(ZOOMS[Math.max(0, ZOOMS.indexOf(zoom) - 1)]);
      if (act === 'tools' && rec) return toolsSheet(rec);
      if (act === 'menu' && rec) {
        const file = new File([rec.blob], rec.name, { type: 'application/pdf' });
        const rows = [];
        if (canShareFiles([file])) rows.push({ icon: 'share', label: t('share'), onClick: () => shareFiles([file]) });
        rows.push({ icon: 'download', label: t('download'), onClick: () => downloadBlob(file, rec.name) });
        rows.push({ icon: 'edit', label: t('rename'), onClick: async () => {
          const v = await promptDialog(t('fileName'), baseName(rec.name));
          if (!v) return;
          rec.name = pdfName(v); await window.Store.put(rec);
          $('.topbar h1').textContent = shown(rec.name);
        } });
        rows.push({ icon: 'trash', label: t('deleteFile'), danger: true, onClick: async () => {
          if (await confirmDialog(t('confirmDeleteFile'), t('delete'), true)) { await window.Store.remove(rec.id); toast(t('deleted')); back(); }
        } });
        return sheet(shown(rec.name), rows);
      }
    };
  }

  /* ------------------------------------------------------------------ */
  /* Document reader (Word, Excel, text)                                  */
  /* ------------------------------------------------------------------ */

  async function renderDoc(route) {
    const rec = route.temp ? state.tempDoc : await window.Store.get(route.id);
    if (!rec) return go({ name: 'home' }, true);
    app.innerHTML = `<section class="screen viewer reader" data-screen="doc">
      <header class="topbar">
        <button class="icon-btn" data-act="back" aria-label="${esc(t('back'))}">${icon('back', 'flip-rtl')}</button>
        <h1 style="font-size:17px">${esc(shown(rec.name))}</h1>
        <button class="icon-btn" data-act="search" aria-label="${esc(t('search'))}" title="${esc(t('search'))}">${icon('search')}</button>
        <button class="icon-btn" data-act="menu" aria-label="${esc(t('more'))}">${icon('more')}</button>
      </header>
      ${searchBarHtml()}
      <div class="sheet-tabs hidden"></div>
      <div class="rscroll"><article class="rdoc" dir="auto"></article></div>
      <div class="vctl">
        <button class="icon-btn" data-act="fdown" aria-label="${esc(t('fontSize'))} −"><span class="aa small">A</span></button>
        <button class="vbtn" data-act="topdf">${icon('convert')}<span>${esc(t('toPdf'))}</span></button>
        <button class="icon-btn" data-act="fup" aria-label="${esc(t('fontSize'))} +"><span class="aa">A</span></button>
      </div>
    </section>`;
    const art = $('.rdoc'), scroll = $('.rscroll'), tabs = $('.sheet-tabs');
    let font = S.get('readerFont', 16);
    const applyFont = () => { art.style.fontSize = font + 'px'; };
    applyFont();
    loading(true, t('reading'));
    let doc;
    try { doc = await window.Docs.read(rec.blob, rec.kind, rec.name); }
    catch (err) { console.warn(err); loading(false); toast(t('damaged')); return; }
    loading(false);
    if (!$('[data-screen="doc"]')) return;
    let sheetIdx = 0;
    const paint = () => {
      if (doc.sheets) {
        art.innerHTML = doc.sheets.length ? `<div class="table-wrap">${doc.sheets[sheetIdx].html}</div>` : `<p class="muted">${esc(t('emptyDoc'))}</p>`;
      } else {
        art.innerHTML = doc.html && art.ownerDocument && doc.html.replace(/<[^>]*>|&#8203;|\s/g, '') ? doc.html : `<p class="muted">${esc(t('emptyDoc'))}</p>`;
      }
      art.classList.toggle('plain', !!doc.text);
      scroll.scrollTop = 0;
    };
    if (doc.sheets && doc.sheets.length > 1) {
      tabs.classList.remove('hidden');
      tabs.innerHTML = doc.sheets.map((x, i) => `<button data-sheet="${i}" aria-pressed="${i === 0}" dir="auto">${esc(x.name)}</button>`).join('');
    }
    paint();

    // Search: <mark> around every match in the text.
    let marks = [];
    const unmark = () => {
      $$('mark.hl', art).forEach((m) => { const p = m.parentNode; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize(); });
      marks = [];
    };
    const search = wireSearch(app, async (q) => {
      unmark();
      if (!q) return 0;
      const nq = q.toLowerCase();
      const walker = document.createTreeWalker(art, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const node of nodes) {
        const low = node.nodeValue.toLowerCase();
        let at = low.indexOf(nq);
        if (at < 0) continue;
        let n = node;
        while (at >= 0 && marks.length < 3000) {
          const after = n.splitText(at);
          n = after.splitText(nq.length);
          const m = document.createElement('mark');
          m.className = 'hl';
          after.parentNode.replaceChild(m, after);
          m.appendChild(after);
          marks.push(m);
          at = n.nodeValue.toLowerCase().indexOf(nq);
        }
      }
      return marks.length;
    }, async (idx) => {
      marks.forEach((m, i) => m.classList.toggle('cur', i === idx));
      const m = marks[idx], r = m.getBoundingClientRect(), sr = scroll.getBoundingClientRect();
      scroll.scrollTop += r.top - sr.top - scroll.clientHeight / 3;
      const tw = m.closest('.table-wrap');
      if (tw) { const tr = tw.getBoundingClientRect(); tw.scrollLeft += r.left - tr.left - tw.clientWidth / 2; }
    });

    const toPdf = async () => {
      loading(true, t('converting'));
      try {
        const out = await window.Docs.toPdf(doc, shown(rec.name), progress);
        const pdfRec = await saveRecord(out.bytes, pdfName(shown(rec.name)), out.pages);
        loading(false);
        toast(t('convertedPdf'));
        go({ name: 'viewer', id: pdfRec.id });
      } catch (err) { console.warn(err); loading(false); toast(t('damaged')); }
    };
    app.onclick = async (e) => {
      const tab = e.target.closest('[data-sheet]');
      if (tab) {
        search.close();
        sheetIdx = +tab.dataset.sheet;
        $$('[data-sheet]', tabs).forEach((b) => b.setAttribute('aria-pressed', String(b === tab)));
        return paint();
      }
      const a = e.target.closest('[data-act]');
      if (!a) return;
      const act = a.dataset.act;
      if (act === 'back') return back();
      if (act === 'search') return search.open();
      if (search.act(act)) return;
      if (act === 'fup' || act === 'fdown') {
        font = Math.max(12, Math.min(32, font + (act === 'fup' ? 2 : -2)));
        S.set('readerFont', font); return applyFont();
      }
      if (act === 'topdf') return toPdf();
      if (act === 'menu') {
        const file = new File([rec.blob], rec.name, { type: rec.blob.type || 'application/octet-stream' });
        const rows = [{ icon: 'convert', label: t('toPdf'), onClick: toPdf }];
        if (canShareFiles([file])) rows.push({ icon: 'share', label: t('share'), onClick: () => shareFiles([file]) });
        rows.push({ icon: 'download', label: t('download'), onClick: () => downloadBlob(file, rec.name) });
        if (!route.temp) {
          rows.push({ icon: 'edit', label: t('rename'), onClick: async () => {
            const ext = (rec.name.match(/\.[a-z0-9]{1,5}$/i) || [''])[0];
            const v = await promptDialog(t('fileName'), shown(rec.name));
            if (!v) return;
            rec.name = baseName(v) + ext; await window.Store.put(rec);
            $('.topbar h1').textContent = shown(rec.name);
          } });
          rows.push({ icon: 'trash', label: t('deleteFile'), danger: true, onClick: async () => {
            if (await confirmDialog(t('confirmDeleteFile'), t('delete'), true)) { await window.Store.remove(rec.id); toast(t('deleted')); back(); }
          } });
        }
        return sheet(shown(rec.name), rows);
      }
    };
  }

  /* ------------------------------------------------------------------ */
  /* Settings, more apps, suggest a feature                               */
  /* ------------------------------------------------------------------ */

  function local(v) {
    if (!v || typeof v === 'string') return v || '';
    return v[window.I18n.lang] || v.en || v.ar || Object.values(v)[0] || '';
  }
  function moreApps() {
    return ((CFG.moreApps || {}).apps || []).filter((x) => x && x.url && /^https:\/\//.test(x.url));
  }
  function moreAppsList(apps) {
    return `<div class="more-apps">${apps.map((x) => `
        <a class="more-app" href="${esc(x.url)}" target="_blank" rel="noopener">
          ${x.icon ? `<img alt="" src="${esc(x.icon)}" loading="lazy">` : `<span class="more-app-ph">${icon('grid')}</span>`}
          <span class="more-app-text"><strong>${esc(local(x.name))}</strong><small>${esc(local(x.desc))}</small></span>
          <span class="btn small">${esc(t('getApp'))}</span>
        </a>`).join('')}</div>`;
  }
  function moreAppsCard() {
    const apps = moreApps();
    if (!apps.length) return '';
    const dev = (CFG.moreApps || {}).developer;
    return `<div class="card"><h3>${esc(t('moreApps'))}${dev ? ` · ${esc(dev)}` : ''}</h3><div style="padding:4px 10px 10px">${moreAppsList(apps)}</div></div>`;
  }
  function appsSheet() {
    const dev = (CFG.moreApps || {}).developer;
    const bd = overlay(`<div class="sheet" role="dialog" aria-modal="true"><div class="grip"></div>
      <h3>${esc(t('moreApps'))}${dev ? ` · ${esc(dev)}` : ''}</h3>${moreAppsList(moreApps())}</div>`);
    bd.addEventListener('click', (e) => { if (e.target === bd) bd.remove(); });
  }

  function renderFeedback() {
    const draft = S.get('feedbackDraft', '');
    const contact = S.get('feedbackContact', '');
    app.innerHTML = `<section class="screen" data-screen="feedback">
      ${toolHeader(t('suggest'))}
      <main class="content">
        <div class="card feedback" style="padding:14px">
          <p>${esc(t('suggestIntro'))}</p>
          <textarea id="fb-msg" rows="7" maxlength="3000" dir="auto" placeholder="${esc(t('suggestPlaceholder'))}">${esc(draft)}</textarea>
          <input id="fb-contact" type="text" maxlength="120" dir="auto" autocomplete="email" placeholder="${esc(t('suggestContact'))}" value="${esc(contact)}">
        </div>
      </main>
      <footer class="actionbar"><div class="inner">
        <button class="btn primary" data-act="send">${icon('send', 'flip-rtl')}${esc(t('send'))}</button>
      </div></footer>
    </section>`;
    const msg = $('#fb-msg'), who = $('#fb-contact');
    msg.oninput = () => S.set('feedbackDraft', msg.value);
    who.oninput = () => S.set('feedbackContact', who.value);
    const mailto = () => CFG.supportEmail ? `mailto:${CFG.supportEmail}?subject=${encodeURIComponent(appName() + ' — ' + t('suggest'))}&body=${encodeURIComponent(msg.value + (who.value ? '\n\n' + who.value : ''))}` : '';
    app.onclick = async (e) => {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      if (a.dataset.act === 'back') return back();
      if (a.dataset.act !== 'send') return;
      const text = msg.value.trim();
      if (!text) { toast(t('suggestEmpty')); msg.focus(); return; }
      const endpoint = (CFG.feedback && CFG.feedback.endpoint) || '';
      if (!endpoint) { if (mailto()) location.href = mailto(); return; }
      a.disabled = true;
      loading(true);
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            _subject: `${appName()} — Feature request / اقتراح ميزة`,
            _template: 'table',
            _captcha: 'false',
            app: appName(),
            message: text,
            contact: who.value.trim() || '-',
            language: window.I18n.lang,
            version: APP_VERSION,
            device: navigator.userAgent.slice(0, 160)
          })
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        loading(false);
        S.set('feedbackDraft', '');
        toast(t('suggestSent'));
        back();
      } catch (err) {
        console.warn(err);
        loading(false);
        a.disabled = false;
        if (mailto()) sheet(t('suggestFail'), [{ icon: 'send', label: t('suggestEmail'), onClick: () => { location.href = mailto(); } }]);
        else toast(t('suggestFail'));
      }
    };
  }

  function renderSettings() {
    const seg = (key, items, cur) => `<div class="seg" data-key="${key}">${items.map((v) =>
      `<button data-v="${esc(v.v)}" aria-pressed="${v.v === cur}">${esc(v.l)}</button>`).join('')}</div>`;
    app.innerHTML = `<section class="screen" data-screen="settings">
      ${toolHeader(t('settings'))}
      <main class="content">
        <div class="card"><h3>${esc(t('language'))}</h3>
          ${seg('lang', CFG.languages.map((l) => ({ v: l, l: window.I18n.STRINGS[l].langName })), window.I18n.lang)}</div>
        <div class="card"><h3>${esc(t('defaultCompression'))}</h3>
          ${seg('compressLevel', ['light', 'medium', 'strong'].map((v) => ({ v, l: t('compressLevels.' + v) })), S.get('compressLevel', CFG.defaultCompression))}</div>
        <div class="card"><h3>${esc(t('imagePageSize'))}</h3>
          ${seg('imagePageSize', ['a4', 'letter', 'fit'].map((v) => ({ v, l: t('sizes.' + v) })), S.get('imagePageSize', CFG.defaultImagePageSize))}</div>
        <div class="card"><button class="suggest-card flat" data-act="suggest" style="padding:10px">${icon('idea')}
          <span><strong>${esc(t('suggest'))}</strong><small>${esc(t('suggestCardBody'))}</small></span>${icon('right', 'flip-rtl')}</button></div>
        ${moreAppsCard()}
        <div class="card"><button class="row" data-act="wipe" style="display:flex;gap:12px;align-items:center;width:100%;padding:12px;color:var(--danger)">${icon('trash')}<span>${esc(t('deleteAll'))}</span></button></div>
        <div class="card"><h3>${esc(t('about'))}</h3>
          <div class="about"><strong>${esc(appName())}</strong> · ${esc(t('version'))} ${APP_VERSION}<br>
          ${esc(t('developer'))}: ${esc(CFG.developer || '')}<br>${esc(t('privacyNote'))}
          ${CFG.privacyPolicyUrl ? `<br><a href="${esc(CFG.privacyPolicyUrl)}" target="_blank" rel="noopener">${esc(t('privacyPolicy'))}</a>` : ''}
          ${CFG.supportEmail ? `<br><a href="mailto:${esc(CFG.supportEmail)}">${esc(t('contact'))}</a> · <span dir="ltr">${esc(CFG.supportEmail)}</span>` : ''}
          ${consentLink() ? `<br><a href="${esc(consentLink())}">${esc(t('privacyAds'))}</a>` : ''}</div></div>
      </main>
    </section>`;
    app.onclick = async (e) => {
      const a = e.target.closest('[data-act]');
      if (a && a.dataset.act === 'back') return back();
      if (a && a.dataset.act === 'suggest') return go({ name: 'feedback' });
      if (a && a.dataset.act === 'wipe') {
        if (!(await confirmDialog(t('confirmDeleteAll'), t('delete'), true))) return;
        for (const r of await window.Store.all()) await window.Store.remove(r.id);
        return toast(t('deleted'));
      }
      const b = e.target.closest('.seg button');
      if (!b) return;
      const key = b.parentElement.dataset.key;
      if (key === 'lang') { S.set('lang', b.dataset.v); window.I18n.setLang(b.dataset.v); document.title = appName(); }
      else S.set(key, b.dataset.v);
      renderSettings();
    };
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                 */
  /* ------------------------------------------------------------------ */

  function boot() {
    const root = document.documentElement.style;
    root.setProperty('--primary', CFG.colors.primary);
    root.setProperty('--primary-dark', CFG.colors.primaryDark);
    root.setProperty('--accent', CFG.colors.accent);
    window.I18n.setLang(window.I18n.pickInitial(CFG.defaultLanguage, CFG.languages, S.get('lang', null)));
    document.title = appName();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.installPrompt = e;
      if (history.state == null || history.state.name === 'home') renderHome();
    });
    if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.WARAQA_NO_SW) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    const s0 = history.state;
    let navType = 'navigate';
    try { navType = performance.getEntriesByType('navigation')[0].type; } catch (e) { /* older browsers */ }
    const params = new URLSearchParams(location.search);
    if (params.has('shared') || params.has('open')) {
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* sandboxed */ }
      go({ name: 'home' }, true);
    } else if (s0 && navType !== 'navigate' && (s0.name === 'viewer' && s0.id || s0.name === 'doc' && s0.id || s0.name === 'settings')) show(s0);
    else go({ name: 'home' }, true);
    if (params.has('shared')) receiveShared();
    // "Open with" (file handling): the launch queue hands over the chosen files.
    if ('launchQueue' in window) {
      window.launchQueue.setConsumer(async (lp) => {
        if (!lp || !lp.files || !lp.files.length) return;
        try { openFiles(await Promise.all(lp.files.map((h) => h.getFile()))); } catch (e) { console.warn(e); toast(t('unknownFile')); }
      });
    }
  }

  /** Files sent with "Share to Waraqa PDF": the service worker kept them in a cache for us. */
  async function receiveShared() {
    try {
      const cache = await caches.open('waraqa-pdf-shared');
      const keys = await cache.keys();
      const files = [];
      for (const req of keys) {
        const res = await cache.match(req);
        const blob = await res.blob();
        files.push(new File([blob], decodeURIComponent(res.headers.get('x-name') || 'document'), { type: blob.type || '' }));
        await cache.delete(req);
      }
      if (files.length) openFiles(files); else toast(t('nothingShared'));
    } catch (e) { console.warn(e); toast(t('nothingShared')); }
  }

  window.WaraqaPdf = { state, go, startTool, openFiles };
  boot();
})();
