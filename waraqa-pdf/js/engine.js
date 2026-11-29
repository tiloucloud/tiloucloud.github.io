/*
 * PDF engine: every operation runs in the browser, on the device. Nothing is uploaded.
 *  - pdf-lib (vendor/pdf-lib.min.js, @cantoo fork with encryption) edits and writes PDFs.
 *  - PDF.js (vendor/pdf.min.mjs, loaded on demand) renders pages to images.
 * All functions take and return Uint8Array bytes of unencrypted PDFs (see open()).
 */
(function () {
  'use strict';
  const L = () => window.PDFLib;
  const CFG = window.APP_CONFIG;

  /* ------------------------------------------------------------------ */
  /* Opening files (with password support)                                */
  /* ------------------------------------------------------------------ */

  class PdfError extends Error {
    constructor(code, cause) { super(code); this.code = code; this.cause = cause; }
  }

  const isPdf = (f) => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name || '');
  const isImage = (f) => /^image\//i.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(f.name || '');

  /**
   * After decryption the parser keeps the old cross-reference stream (which still points to /Encrypt)
   * and the encryption dictionary as plain objects. Left in the output they make the file look encrypted
   * to some readers, so they are removed.
   */
  function dropEncryptionLeftovers(doc) {
    const { PDFName, PDFDict } = L();
    for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
      const d = obj instanceof PDFDict ? obj : obj && obj.dict;
      if (!d || !d.get) continue;
      const type = nameOf(d.get(PDFName.of('Type')));
      const isEncryptDict = nameOf(d.get(PDFName.of('Filter'))) === '/Standard' && d.get(PDFName.of('O')) && d.get(PDFName.of('U'));
      if (type === '/XRef' || isEncryptDict) doc.context.delete(ref);
    }
  }

  /**
   * Opens PDF bytes. Encrypted files are decrypted with `password` (or with an empty password when only
   * an owner password restricts them) and returned as plain bytes, so every tool can work on them.
   * Throws PdfError('password') when a password is needed, 'badPassword', or 'damaged'.
   */
  async function open(bytes, password) {
    const { PDFDocument } = L();
    let doc;
    try {
      doc = await PDFDocument.load(bytes, { updateMetadata: false });
      return { doc, bytes, encrypted: false, pages: doc.getPageCount() };
    } catch (e) {
      if (!(e instanceof L().EncryptedPDFError) && !/encrypted/i.test(e.message || '')) throw new PdfError('damaged', e);
    }
    // Encrypted: try the given password, then an empty one (owner-password-only files).
    for (const pw of password != null ? [password] : ['']) {
      try {
        doc = await PDFDocument.load(bytes, { password: pw, updateMetadata: false });
        dropEncryptionLeftovers(doc);
        const plain = await doc.save({ useObjectStreams: true });
        const fresh = await PDFDocument.load(plain, { updateMetadata: false });
        return { doc: fresh, bytes: plain, encrypted: true, needed: pw !== '', pages: fresh.getPageCount() };
      } catch (e) {
        if (password != null && /password/i.test(e.message || '')) throw new PdfError('badPassword', e);
        if (password != null) throw new PdfError('damaged', e);
      }
    }
    throw new PdfError('password');
  }

  /* ------------------------------------------------------------------ */
  /* PDF.js rendering                                                     */
  /* ------------------------------------------------------------------ */

  const base = () => new URL('vendor/', document.baseURI).href;
  let pdfjsPromise = null;
  function pdfjs() {
    if (!pdfjsPromise) {
      pdfjsPromise = import(base() + 'pdf.min.mjs').then((lib) => {
        lib.GlobalWorkerOptions.workerSrc = base() + 'pdf.worker.min.mjs';
        return lib;
      }).catch((e) => { pdfjsPromise = null; throw e; });
    }
    return pdfjsPromise;
  }

  /** PDF.js document for unencrypted bytes. The bytes are copied (PDF.js takes ownership of its copy). */
  async function view(bytes) {
    const lib = await pdfjs();
    return lib.getDocument({ data: bytes.slice(), isEvalSupported: false, enableXfa: false }).promise;
  }

  /** Renders one page (0-based) to a canvas `width` px wide (or with a fixed `scale`). */
  async function render(pdf, index, opts) {
    const page = await pdf.getPage(index + 1);
    const v1 = page.getViewport({ scale: 1 });
    const scale = opts.scale || opts.width / v1.width;
    const vp = page.getViewport({ scale });
    const canvas = opts.canvas || document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    // PDF.js draws glyph by glyph: an inherited right-to-left direction (Arabic UI) would shift every glyph.
    canvas.setAttribute('dir', 'ltr');
    const ctx = canvas.getContext('2d');
    ctx.direction = 'ltr';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp, background: 'white' }).promise;
    page.cleanup();
    return canvas;
  }

  /** Page sizes in points as displayed (rotation applied): [{ w, h }] */
  async function pageSizes(pdf) {
    const out = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const vp = (await pdf.getPage(i)).getViewport({ scale: 1 });
      out.push({ w: vp.width, h: vp.height });
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* Images                                                               */
  /* ------------------------------------------------------------------ */

  async function decodeImage(blob) {
    if (window.createImageBitmap) {
      try { return await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch (e) { /* fall back */ }
    }
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }

  function toBlob(canvas, type, q) {
    return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('encode'))), type, q));
  }

  /** Photo → { bytes, kind: 'jpg'|'png', w, h } ready to embed (EXIF rotation applied, size capped). */
  async function prepareImage(file) {
    const max = CFG.maxImageSide || 2600;
    const src = await decodeImage(file);
    const w0 = src.width, h0 = src.height;
    if (!w0 || !h0) throw new PdfError('image');
    const isPng = /png$/i.test(file.type) || /\.png$/i.test(file.name || '');
    if (isPng && Math.max(w0, h0) <= max) {
      return { bytes: new Uint8Array(await file.arrayBuffer()), kind: 'png', w: w0, h: h0 };
    }
    const k = Math.min(1, max / Math.max(w0, h0));
    const c = document.createElement('canvas');
    c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(src, 0, 0, c.width, c.height);
    if (src.close) src.close();
    return { bytes: new Uint8Array(await (await toBlob(c, 'image/jpeg', 0.9)).arrayBuffer()), kind: 'jpg', w: c.width, h: c.height };
  }

  const SIZES = { a4: [595.28, 841.89], letter: [612, 792] };

  async function addImagePage(out, file, pageSize) {
    const im = await prepareImage(file);
    const img = im.kind === 'png' ? await out.embedPng(im.bytes) : await out.embedJpg(im.bytes);
    let pw, ph, x, y, dw, dh;
    if (SIZES[pageSize]) {
      [pw, ph] = SIZES[pageSize];
      if (im.w > im.h) [pw, ph] = [ph, pw];            // landscape photo → landscape page
      const margin = 18;
      const k = Math.min((pw - 2 * margin) / im.w, (ph - 2 * margin) / im.h);
      dw = im.w * k; dh = im.h * k; x = (pw - dw) / 2; y = (ph - dh) / 2;
    } else {
      const k = 841.89 / Math.max(im.w, im.h);         // longest side = A4 height
      pw = dw = im.w * k; ph = dh = im.h * k; x = 0; y = 0;
    }
    const page = out.addPage([pw, ph]);
    page.drawImage(img, { x, y, width: dw, height: dh });
  }

  /* ------------------------------------------------------------------ */
  /* Tools                                                                */
  /* ------------------------------------------------------------------ */

  async function newDoc(title) {
    const d = await L().PDFDocument.create();
    d.setProducer(CFG.appName.en);
    d.setCreator(CFG.appName.en);
    if (title) d.setTitle(title);
    return d;
  }
  const save = (d) => d.save({ useObjectStreams: true });

  /** Merge PDFs and images. items: [{ kind: 'pdf', bytes } | { kind: 'image', file }] */
  async function merge(items, opts, onProgress) {
    const out = await newDoc(opts.title);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.kind === 'pdf') {
        const src = await L().PDFDocument.load(it.bytes, { updateMetadata: false });
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
      } else {
        await addImagePage(out, it.file, opts.pageSize || 'a4');
      }
      if (onProgress) onProgress((i + 1) / items.length);
    }
    return save(out);
  }

  /**
   * New PDF from some pages of `bytes`.
   * pages: [{ index, rotate }] in output order; rotate = degrees added to the page's own rotation.
   */
  async function rebuild(bytes, pages, title) {
    const { degrees } = L();
    const src = await L().PDFDocument.load(bytes, { updateMetadata: false });
    const out = await newDoc(title || src.getTitle());
    const copied = await out.copyPages(src, pages.map((p) => p.index));
    copied.forEach((p, i) => {
      const add = pages[i].rotate || 0;
      if (add) p.setRotation(degrees((((p.getRotation().angle + add) % 360) + 360) % 360));
      out.addPage(p);
    });
    return save(out);
  }

  /** "1-3, 5, 8-" → [[0,1,2],[4],[7..n-1]] (0-based groups). Returns null when invalid. */
  function parseRanges(text, count) {
    const groups = [];
    const parts = String(text).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).split(/[,،;\s]+/).filter(Boolean);
    if (!parts.length) return null;
    for (const part of parts) {
      const m = part.match(/^(\d*)\s*[-–]\s*(\d*)$|^(\d+)$/);
      if (!m) return null;
      let a, b;
      if (m[3]) { a = b = +m[3]; } else { a = m[1] ? +m[1] : 1; b = m[2] ? +m[2] : count; }
      if (a < 1 || b > count || a > b) return null;
      const g = [];
      for (let i = a; i <= b; i++) g.push(i - 1);
      groups.push(g);
    }
    return groups;
  }

  /* ---------------- Compression ---------------- */

  const LEVELS = {
    light: { max: 2200, q: 0.82 },
    medium: { max: 1600, q: 0.68 },
    strong: { max: 1100, q: 0.5 }
  };

  function nameOf(obj) { return obj && obj.asString ? obj.asString() : obj && obj.toString ? obj.toString() : ''; }

  /** Pixels of a raw (Flate or uncompressed) 8-bit RGB/Gray image, or null when unsupported. */
  function rawPixels(stream, dict, w, h) {
    const { PDFName, PDFArray, decodePDFRawStream } = L();
    const cs = dict.lookup(PDFName.of('ColorSpace'));
    let comps = 0;
    const csName = cs instanceof PDFArray ? nameOf(cs.lookup(0)) : nameOf(cs);
    if (csName === '/DeviceRGB' || csName === '/CalRGB') comps = 3;
    else if (csName === '/DeviceGray' || csName === '/CalGray') comps = 1;
    else if (csName === '/ICCBased' && cs instanceof PDFArray) {
      const icc = cs.lookup(1);
      const n = icc && icc.dict && icc.dict.lookup(PDFName.of('N'));
      comps = n ? n.asNumber() : 0;
      if (comps !== 1 && comps !== 3) comps = 0;
    }
    if (!comps) return null;
    let data;
    try { data = decodePDFRawStream(stream).decode(); } catch (e) { return null; }
    if (data.length < w * h * comps) return null;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let i = 0, j = 0; i < w * h; i++, j += comps) {
      const o = i * 4;
      if (comps === 3) { rgba[o] = data[j]; rgba[o + 1] = data[j + 1]; rgba[o + 2] = data[j + 2]; }
      else { rgba[o] = rgba[o + 1] = rgba[o + 2] = data[j]; }
      rgba[o + 3] = 255;
    }
    return new ImageData(rgba, w, h);
  }

  /**
   * Recompresses the photos inside the PDF (text and drawings stay sharp and selectable),
   * then rewrites the file with compressed object streams.
   * Returns { bytes, images: number of images made smaller }.
   */
  async function compress(bytes, level, onProgress) {
    const { PDFDocument, PDFName, PDFRawStream, PDFNumber, PDFArray, PDFDict } = L();
    const lv = LEVELS[level] || LEVELS.medium;
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    const ctx = doc.context;
    const objects = ctx.enumerateIndirectObjects();

    // Soft masks (transparency) are left untouched: lossy masks give ugly edges.
    const masks = new Set();
    for (const [, obj] of objects) {
      const d = obj instanceof PDFDict ? obj : obj && obj.dict;
      if (!d || !d.get) continue;
      for (const k of ['SMask', 'Mask']) {
        const m = d.get(PDFName.of(k));
        if (m && m.objectNumber !== undefined) masks.add(m.toString());
      }
    }

    const images = objects.filter(([ref, obj]) => obj instanceof PDFRawStream &&
      nameOf(obj.dict.get(PDFName.of('Subtype'))) === '/Image' && !masks.has(ref.toString()));
    let changed = 0;
    for (let i = 0; i < images.length; i++) {
      const [ref, stream] = images[i];
      if (onProgress) onProgress(i / Math.max(1, images.length));
      try {
        const d = stream.dict;
        if (d.get(PDFName.of('ImageMask'))) continue;
        if (d.get(PDFName.of('Decode'))) continue;
        const bpc = d.lookup(PDFName.of('BitsPerComponent'));
        const w = d.lookup(PDFName.of('Width')).asNumber();
        const h = d.lookup(PDFName.of('Height')).asNumber();
        if (w * h < 20000) continue;                       // icons and tiny pictures: not worth it
        let filter = d.lookup(PDFName.of('Filter'));
        if (filter instanceof PDFArray) filter = filter.size() === 1 ? filter.lookup(0) : null;
        const f = filter ? nameOf(filter) : '';
        let source = null;
        if (f === '/DCTDecode') {
          const cs = nameOf(d.lookup(PDFName.of('ColorSpace')));
          if (cs === '/DeviceCMYK') continue;
          source = await decodeImage(new Blob([stream.contents], { type: 'image/jpeg' }));
        } else if ((f === '/FlateDecode' || f === '') && bpc && bpc.asNumber() === 8 && !d.get(PDFName.of('DecodeParms'))) {
          const px = rawPixels(stream, d, w, h);
          if (!px) continue;
          source = await createImageBitmap(px);
        } else continue;

        const k = Math.min(1, lv.max / Math.max(w, h));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.imageSmoothingQuality = 'high';
        g.drawImage(source, 0, 0, c.width, c.height);
        if (source.close) source.close();
        const jpg = new Uint8Array(await (await toBlob(c, 'image/jpeg', lv.q)).arrayBuffer());
        if (jpg.length >= stream.contents.length * 0.95) continue;

        const nd = ctx.obj({});
        nd.set(PDFName.of('Type'), PDFName.of('XObject'));
        nd.set(PDFName.of('Subtype'), PDFName.of('Image'));
        nd.set(PDFName.of('Width'), PDFNumber.of(c.width));
        nd.set(PDFName.of('Height'), PDFNumber.of(c.height));
        nd.set(PDFName.of('ColorSpace'), PDFName.of('DeviceRGB'));
        nd.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8));
        nd.set(PDFName.of('Filter'), PDFName.of('DCTDecode'));
        for (const keep of ['SMask', 'Interpolate', 'Intent', 'OC']) {
          const v = d.get(PDFName.of(keep));
          if (v) nd.set(PDFName.of(keep), v);
        }
        ctx.assign(ref, PDFRawStream.of(nd, jpg));
        changed++;
      } catch (e) { /* leave this image as it was */ }
      if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0));
    }
    if (onProgress) onProgress(1);
    const out = await doc.save({ useObjectStreams: true });
    return { bytes: out.length < bytes.length ? out : bytes, images: changed, smaller: out.length < bytes.length };
  }

  /* ---------------- Signature, text and date ---------------- */

  /**
   * Draws PNG stamps (signatures, text rendered by the browser, dates, check marks) on pages.
   * items: [{ page, u, v, w, h, png: Uint8Array }] — u, v, w, h are fractions of the page as displayed
   * (top-left origin, page rotation applied), so they match what the user saw on screen.
   */
  async function stamp(bytes, items) {
    const { PDFDocument, degrees } = L();
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    const cache = new Map();
    for (const it of items) {
      const page = doc.getPage(it.page);
      const box = page.getCropBox();
      const rot = ((page.getRotation().angle % 360) + 360) % 360;
      const side = rot === 90 || rot === 270;
      const vw = side ? box.height : box.width;
      const vh = side ? box.width : box.height;
      // Visual point (fractions from the top-left) → PDF user space.
      const map = (u, v) => {
        if (rot === 90) return [box.x + v * box.width, box.y + u * box.height];
        if (rot === 180) return [box.x + (1 - u) * box.width, box.y + v * box.height];
        if (rot === 270) return [box.x + (1 - v) * box.width, box.y + (1 - u) * box.height];
        return [box.x + u * box.width, box.y + (1 - v) * box.height];
      };
      const key = it.png;
      let img = cache.get(key);
      if (!img) { img = await doc.embedPng(it.png); cache.set(key, img); }
      const [x, y] = map(it.u, it.v + it.h);              // bottom-left corner as displayed
      page.drawImage(img, { x, y, width: it.w * vw, height: it.h * vh, rotate: degrees(rot) });
    }
    return doc.save({ useObjectStreams: true });
  }

  /* ---------------- Conversion ---------------- */

  /** PDF pages → images. opts: { format: 'jpg'|'png', dpi, pages: [indices] } → [{ index, blob }] */
  async function toImages(bytes, opts, onProgress) {
    const pdf = await view(bytes);
    const out = [];
    const list = opts.pages || [...Array(pdf.numPages).keys()];
    const type = opts.format === 'png' ? 'image/png' : 'image/jpeg';
    for (let i = 0; i < list.length; i++) {
      const page = await pdf.getPage(list[i] + 1);
      const v1 = page.getViewport({ scale: 1 });
      // Keep phones safe: never more than ~16 megapixels per page.
      let scale = (opts.dpi || 150) / 72;
      const mp = (v1.width * scale) * (v1.height * scale);
      if (mp > 16e6) scale *= Math.sqrt(16e6 / mp);
      const c = await render(pdf, list[i], { scale });
      out.push({ index: list[i], blob: await toBlob(c, type, 0.9) });
      c.width = c.height = 0;
      if (onProgress) onProgress((i + 1) / list.length);
    }
    pdf.destroy();
    return out;
  }

  /* ---------------- Password ---------------- */

  async function lock(bytes, password) {
    const doc = await L().PDFDocument.load(bytes, { updateMetadata: false });
    doc.encrypt({
      userPassword: password,
      ownerPassword: password,
      permissions: { printing: 'highResolution', modifying: true, copying: true, annotating: true, fillingForms: true, contentAccessibility: true, documentAssembly: true }
    });
    return doc.save();
  }

  window.Engine = {
    PdfError, isPdf, isImage, open, view, render, pageSizes, pdfjs,
    merge, rebuild, parseRanges, compress, stamp, toImages, lock, toBlob, decodeImage, LEVELS
  };
})();
