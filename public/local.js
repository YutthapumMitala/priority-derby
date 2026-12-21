// Host-device storage (IndexedDB): slide decks and design references stay in this browser and are never uploaded.
// The server only knows which deck and slide is showing; a Projector window in the same browser reads the files from here.
(function (root) {
  'use strict';
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((ok, bad) => {
    const r = indexedDB.open('pd-host', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('decks', { keyPath: 'id' }); r.result.createObjectStore('refs', { keyPath: 'id' }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error);
  }));
  const tx = (store, mode, fn) => db().then((d) => new Promise((ok, bad) => { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => ok(q.result); t.onerror = () => bad(t.error); }));
  const all = (store) => tx(store, 'readonly', (s) => s.getAll());
  const put = (store, v) => tx(store, 'readwrite', (s) => s.put(v));
  const del = (store, id) => tx(store, 'readwrite', (s) => s.delete(id));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // shortcut: page count read from the PDF text (no PDF library offline); PDFs with compressed object streams return 0 and the Host types the count.
  const pdfPages = async (blob) => ((await blob.text()).match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
  const urls = new Map();
  const url = (key, blob) => { if (!urls.has(key)) urls.set(key, URL.createObjectURL(blob)); return urls.get(key); };
  // One slide as markup that keeps the original aspect ratio inside a 16:9 box. PDFs use the browser's own viewer at that page.
  const slideHtml = (sl) => sl.kind === 'pdf'
    ? '<embed src="' + url(sl.fid, sl.blob) + '#page=' + sl.page + '&toolbar=0&navpanes=0&view=Fit" type="application/pdf" class="slidefile" title="' + (sl.name || '').replace(/"/g, '') + '">'
    : '<img src="' + url(sl.fid, sl.blob) + '" alt="' + (sl.name || 'สไลด์').replace(/"/g, '') + '" class="slidefile">';
  root.PDLOCAL = { all, put, del, uid, pdfPages, url, slideHtml };
})(window);
