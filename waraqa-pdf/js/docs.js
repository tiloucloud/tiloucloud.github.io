/*
 * Waraqa PDF — documents other than PDF (reader + "convert to PDF").
 *  - Word .docx                    → HTML   (vendor/mammoth.browser.min.js, loaded on demand)
 *  - Excel .xlsx/.xls/.ods/.csv    → tables (vendor/xlsx.full.min.js, loaded on demand)
 *  - Text / Markdown / JSON / …    → text
 *  - HTML files                    → cleaned HTML (no scripts, no external links or images)
 * Everything runs on the device.
 */
(function () {
  'use strict';

  const SHEET_EXT = /\.(xlsx|xlsm|xlsb|xls|ods|fods|csv|tsv)$/i;
  const TEXT_EXT = /\.(txt|text|md|markdown|json|xml|log|ini|cfg|conf|yml|yaml|srt|vtt|js|css|py|java|c|cpp|h|sh)$/i;
  const MONO_EXT = /\.(json|xml|log|ini|cfg|conf|yml|yaml|js|css|py|java|c|cpp|h|sh)$/i;
  const HTML_EXT = /\.(html?|xhtml)$/i;
  const IMAGE_EXT = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;

  /** 'pdf' | 'image' | 'docx' | 'sheet' | 'text' | 'html' | 'unsupported' | 'unknown' */
  function kindOf(file) {
    const n = (file.name || '').toLowerCase(), m = (file.type || '').toLowerCase();
    if (m === 'application/pdf' || n.endsWith('.pdf')) return 'pdf';
    if (n.endsWith('.docx') || n.endsWith('.docm') || n.endsWith('.dotx') || m.includes('wordprocessingml')) return 'docx';
    if (SHEET_EXT.test(n) || m.includes('spreadsheet') || m.includes('ms-excel') || m === 'text/csv' || m === 'text/tab-separated-values') return 'sheet';
    if (HTML_EXT.test(n) || m === 'text/html') return 'html';
    if (m.startsWith('image/') || IMAGE_EXT.test(n)) return 'image';
    if (TEXT_EXT.test(n) || m.startsWith('text/') || m === 'application/json') return 'text';
    if (/\.(doc|dot|odt|rtf|pptx?|ppsx?|odp|pages|key|epub)$/i.test(n) || m === 'application/msword') return 'unsupported';
    return 'unknown';
  }

  /** Short label shown on the file's badge. */
  function badge(rec) {
    const ext = ((rec.name || '').match(/\.([a-z0-9]{1,5})$/i) || [])[1];
    if (ext) return ext.toUpperCase();
    return { docx: 'DOCX', sheet: 'XLSX', text: 'TXT', html: 'HTML' }[rec.kind] || 'DOC';
  }

  /** Accept list for the file picker. */
  const ACCEPT = [
    'application/pdf', '.pdf',
    '.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xlsx', '.xls', '.ods', '.csv', '.tsv',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel',
    'application/vnd.oasis.opendocument.spreadsheet', 'text/csv',
    '.txt', '.md', '.json', '.xml', '.html', '.htm', 'text/plain', 'text/html',
    '.doc', '.odt', '.rtf', 'application/msword'
  ].join(',');

  /* ---------------------------------------------------------------- */
  /* Libraries, loaded the first time they are needed                   */
  /* ---------------------------------------------------------------- */

  const base = () => new URL('vendor/', document.baseURI).href;
  const loaded = {};
  function loadScript(file, globalName) {
    if (window[globalName]) return Promise.resolve(window[globalName]);
    if (!loaded[file]) {
      loaded[file] = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = base() + file;
        s.onload = () => (window[globalName] ? resolve(window[globalName]) : reject(new Error('lib')));
        s.onerror = () => { delete loaded[file]; reject(new Error('lib')); };
        document.head.appendChild(s);
      });
    }
    return loaded[file];
  }

  /* ---------------------------------------------------------------- */
  /* Reading: file → { html, sheets? }                                  */
  /* ---------------------------------------------------------------- */

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  /** Removes anything active or external from HTML (scripts, frames, forms, links, remote images). */
  function sanitize(root) {
    root.querySelectorAll('script,style,iframe,frame,object,embed,link,meta,base,form,input,button,select,textarea,video,audio,canvas,noscript,svg,math,template').forEach((e) => e.remove());
    root.querySelectorAll('*').forEach((el) => {
      [...el.attributes].forEach((a) => {
        const n = a.name.toLowerCase();
        if (n.startsWith('on') || n === 'srcset' || n === 'style' || n === 'class' || n === 'id' || n === 'target') { el.removeAttribute(a.name); return; }
        if (n === 'src' || n === 'href' || n === 'xlink:href' || n === 'action' || n === 'background' || n === 'poster') {
          if (el.tagName === 'IMG' && /^data:image\/(png|jpe?g|gif|webp|bmp)/i.test(a.value)) return;
          if (el.tagName === 'IMG') el.remove(); else el.removeAttribute(a.name);
        }
      });
    });
    root.querySelectorAll('p,li,td,th,h1,h2,h3,h4,h5,h6,div,blockquote,dd,dt,caption').forEach((e) => e.setAttribute('dir', 'auto'));
    return root;
  }

  function clean(html) {
    const d = document.createElement('div');
    d.innerHTML = html;
    return sanitize(d).innerHTML;
  }

  async function read(blob, kind, name) {
    if (kind === 'docx') {
      const mammoth = await loadScript('mammoth.browser.min.js', 'mammoth');
      const res = await mammoth.convertToHtml({ arrayBuffer: await blob.arrayBuffer() });
      return { html: clean(res.value || '') };
    }
    if (kind === 'sheet') {
      const XLSX = await loadScript('xlsx.full.min.js', 'XLSX');
      const wb = XLSX.read(new Uint8Array(await blob.arrayBuffer()), { type: 'array', cellDates: true, dense: true });
      const sheets = [];
      for (const sn of wb.SheetNames.slice(0, 50)) {
        const ws = wb.Sheets[sn];
        if (!ws || !ws['!ref']) continue;
        const tmp = document.createElement('div');
        tmp.innerHTML = XLSX.utils.sheet_to_html(ws, { header: '', footer: '' });
        const table = tmp.querySelector('table');
        if (!table || !table.textContent.trim()) continue;
        sanitize(tmp);
        sheets.push({ name: sn, html: tmp.querySelector('table').outerHTML });
      }
      return { sheets };
    }
    if (kind === 'html') {
      const doc = new DOMParser().parseFromString(await blob.text(), 'text/html');
      return { html: clean(doc.body ? doc.body.innerHTML : '') };
    }
    // text
    const text = (await blob.text()).replace(/\r\n?/g, '\n');
    const mono = MONO_EXT.test(name || '');
    const lines = text.split('\n').slice(0, 50000).map((l) => `<div class="tline" dir="auto">${escapeHtml(l) || '&#8203;'}</div>`).join('');
    return { html: `<div class="${mono ? 'mono' : ''}">${lines}</div>`, text: true };
  }

  /* ---------------------------------------------------------------- */
  /* Convert to PDF: lay the HTML out on A4 pages, draw each page         */
  /* ---------------------------------------------------------------- */

  const PAGE_W = 794, PAGE_H = 1123, MARGIN = 64;          // A4 at 96 dpi
  const CONTENT_W = PAGE_W - 2 * MARGIN, CONTENT_H = PAGE_H - 2 * MARGIN;
  const DOC_CSS = `
    .wq-doc{display:flow-root;padding:0;margin:0;font-family:'Noto Naskh Arabic','Noto Sans Arabic','Segoe UI',Tahoma,Arial,sans-serif;font-size:14px;line-height:1.6;color:#111;background:#fff;width:${CONTENT_W}px;word-wrap:break-word;overflow-wrap:anywhere}
    .wq-doc *{box-sizing:border-box;max-width:100%}
    .wq-doc p{margin:0 0 .7em}
    .wq-doc h1{font-size:24px;margin:.4em 0 .5em}.wq-doc h2{font-size:20px;margin:.4em 0 .5em}.wq-doc h3{font-size:17px;margin:.4em 0 .4em}
    .wq-doc img{height:auto}
    .wq-doc table{border-collapse:collapse;margin:0 0 1em;font-size:12px;max-width:none}
    .wq-doc td,.wq-doc th{border:1px solid #9ca3af;padding:3px 6px;vertical-align:top;text-align:start}
    .wq-doc .tline{white-space:pre-wrap;margin:0}
    .wq-doc .mono{font-family:'Roboto Mono',Consolas,monospace;font-size:12px}
    .wq-doc .sheet-title{font-weight:700;font-size:15px;margin:0 0 .6em;color:#0F766E}`;
  const BREAK_SEL = 'p,li,tr,h1,h2,h3,h4,h5,h6,img,pre,blockquote,.tline,hr,dt,dd,figure';

  function svgToCanvas(svg, w, h) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c);
      };
      img.onerror = () => reject(new Error('render'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }

  /** HTML fragment → array of A4 page canvases (pageHeight px tall). */
  async function htmlToCanvases(html, pageHeight, onProgress) {
    const host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;visibility:hidden;pointer-events:none';
    host.innerHTML = `<style>${DOC_CSS}</style><div class="wq-doc" dir="auto"></div>`;
    const docEl = host.lastChild;
    docEl.innerHTML = html;
    document.body.appendChild(host);
    try {
      await Promise.all([...docEl.querySelectorAll('img')].map((i) => (i.decode ? i.decode().catch(() => {}) : null)));
      const wide = docEl.scrollWidth;
      if (wide > CONTENT_W + 2) { const z = Math.max(0.35, CONTENT_W / wide); docEl.style.zoom = z; docEl.style.width = (CONTENT_W / z) + 'px'; }
      const top0 = docEl.getBoundingClientRect().top;
      const total = Math.ceil(docEl.getBoundingClientRect().height);
      const marks = [...new Set([...docEl.querySelectorAll(BREAK_SEL)]
        .map((e) => Math.round(e.getBoundingClientRect().bottom - top0)))].filter((b) => b > 0).sort((a, b) => a - b);
      const ranges = [];
      let start = 0;
      while (start < total - 1 && ranges.length < 600) {
        const limit = start + CONTENT_H;
        let end = limit;
        if (limit < total) {
          let best = -1;
          for (const b of marks) { if (b > start + CONTENT_H * 0.3 && b <= limit) best = b; if (b > limit) break; }
          if (best > 0) end = best;
        } else end = total;
        ranges.push([start, end]);
        start = end;
      }
      if (!ranges.length) ranges.push([0, Math.max(1, total)]);
      const xhtml = new XMLSerializer().serializeToString(docEl);
      const style = new XMLSerializer().serializeToString(host.firstChild);
      const scale = pageHeight / PAGE_H;
      const W = Math.round(PAGE_W * scale), H = Math.round(PAGE_H * scale);
      const out = [];
      for (let i = 0; i < ranges.length; i++) {
        const [a, b] = ranges[i];
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${PAGE_W} ${PAGE_H}">` +
          `<rect width="100%" height="100%" fill="#fff"/>` +
          `<foreignObject x="${MARGIN}" y="${MARGIN}" width="${CONTENT_W}" height="${b - a}">` +
          `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${CONTENT_W}px;height:${b - a}px;overflow:hidden">${style}` +
          `<div style="margin-top:${-a}px">${xhtml}</div></div></foreignObject></svg>`;
        out.push(await svgToCanvas(svg, W, H));
        if (onProgress) onProgress((i + 1) / ranges.length);
      }
      return out;
    } finally { host.remove(); }
  }

  /** Read result → PDF bytes (A4 pages, 150 dpi images). */
  async function toPdf(doc, title, onProgress) {
    const html = doc.sheets
      ? doc.sheets.map((s) => (doc.sheets.length > 1 ? `<div class="sheet-title" dir="auto">${escapeHtml(s.name)}</div>` : '') + s.html).join('')
      : (doc.html || '<p></p>');
    const canvases = await htmlToCanvases(html, 1754, (p) => onProgress && onProgress(p * 0.7));
    const { PDFDocument } = window.PDFLib;
    const out = await PDFDocument.create();
    const app = (window.APP_CONFIG.appName || {}).en || 'Waraqa PDF';
    out.setProducer(app); out.setCreator(app);
    if (title) out.setTitle(title);
    for (let i = 0; i < canvases.length; i++) {
      const c = canvases[i];
      const blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('encode'))), 'image/jpeg', 0.88));
      const img = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
      const page = out.addPage([595.28, 841.89]);
      page.drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
      c.width = c.height = 0;
      if (onProgress) onProgress(0.7 + 0.3 * (i + 1) / canvases.length);
    }
    return { bytes: await out.save({ useObjectStreams: true }), pages: canvases.length };
  }

  window.Docs = { kindOf, badge, ACCEPT, read, toPdf, sanitize };
})();
