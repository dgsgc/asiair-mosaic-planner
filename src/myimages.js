// "Your images": the owner's own plate-solved pictures laid over the sky.
// Files are read in the browser and kept in this browser's IndexedDB (not in
// the planner's save file, which stays small); nothing is uploaded anywhere.

import { readFits, readXisf, wcsFromHeader, wcsFootprint, stretchToRgba } from './fits.js';

const DB_NAME = 'astro-mosaic-planner-images';
const STORE = 'images';
const MAX_PICTURE_BYTES = 40e6;

let A = null;
let aladin = null;
let goTo = () => {};
let images = [];
const urls = new Map();
const $ = (sel) => document.querySelector(sel);

// ---- storage ------------------------------------------------------------------

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore(mode, fn) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req?.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

const saveImage = (rec) => withStore('readwrite', (s) => s.put(rec)).catch(() => message('This browser wouldn’t keep the image (private browsing, or storage full): it’s shown until the page is closed.'));
const forgetImage = (id) => withStore('readwrite', (s) => s.delete(id)).catch(() => {});

// ---- reading files -------------------------------------------------------------

const NO_SOLUTION = 'has no plate solution in it. Plate-solve it in a program that writes the solution into the file (Siril, PixInsight’s ImageSolver or ASTAP can), then add that copy.';

/** Turn a chosen file into a stored image record (without its id). */
export async function readImageFile(file) {
  const ext = file.name.toLowerCase().split('.').pop();
  const base = file.name.replace(/\.[^.]+$/, '');
  if (['fit', 'fits', 'fts', 'xisf'].includes(ext)) {
    const buf = await file.arrayBuffer();
    const img = ext === 'xisf' ? await readXisf(buf) : readFits(buf);
    const wcs = wcsFromHeader(img.header, img.scale);
    if (!wcs) {
      if (Object.keys(img.header).some((k) => k.startsWith('PCL:AstrometricSolution'))) {
        throw new Error(`${file.name} keeps its plate solution only in PixInsight’s own form. Save it as FITS from PixInsight, which writes the solution as FITS keywords.`);
      }
      throw new Error(`${file.name} ${NO_SOLUTION}`);
    }
    const rgba = stretchToRgba(img);
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    canvas.getContext('2d').putImageData(new ImageData(rgba, img.width, img.height), 0, 0);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error(`${file.name} couldn’t be turned into a picture.`);
    const fp = wcsFootprint(wcs, img.width, img.height);
    const object = typeof img.header.OBJECT === 'string' && img.header.OBJECT.trim();
    return {
      name: object && !base.toLowerCase().includes(object.toLowerCase()) ? `${object} (${base})` : base,
      blob, format: 'png', wcs, ra: fp.ra, dec: fp.dec, fov: Math.max(fp.width, fp.height),
      size: `${img.fullWidth}×${img.fullHeight}`,
    };
  }
  if (['jpg', 'jpeg', 'png'].includes(ext)) {
    if (file.size > MAX_PICTURE_BYTES) throw new Error(`${file.name} is too big to show (over 40 MB). Save a smaller copy with its coordinates kept.`);
    const avm = readAvm(new TextDecoder('latin1').decode(await file.arrayBuffer()));
    if (!avm) throw new Error(`${file.name} has no sky coordinates (AVM) in it. Use the plate-solved FITS or XISF instead, or a JPEG/PNG saved with AVM coordinates.`);
    return { name: base, blob: file, format: ext === 'png' ? 'png' : 'jpeg', wcs: null, ...avm, size: '' };
  }
  throw new Error(`${file.name} isn’t a FITS, XISF, JPEG or PNG file.`);
}

/** The centre and size from a picture's AVM (XMP) coordinates, or null. Aladin reads the full AVM itself. */
export function readAvm(text) {
  if (!/Spatial\.ReferenceValue/.test(text)) return null;
  const pair = (key) => {
    const m = new RegExp(`Spatial\\.${key}\\b[^>]*>([\\s\\S]*?)</[\\w:]*Spatial\\.${key}>`).exec(text)
      ?? new RegExp(`Spatial\\.${key}="([^"]*)"`).exec(text);
    if (!m) return null;
    const nums = [...m[1].matchAll(/<rdf:li>\s*([-+0-9.eE]+)\s*<\/rdf:li>/g)].map((x) => Number(x[1]));
    const list = nums.length ? nums : m[1].split(/[\s,;]+/).map(Number);
    return list.filter(Number.isFinite);
  };
  const ref = pair('ReferenceValue');
  if (!ref || ref.length < 2) return null;
  const scale = pair('Scale');
  const dim = pair('ReferenceDimension');
  const fov = scale?.length >= 2 && dim?.length >= 2 ? Math.max(Math.abs(scale[0] * dim[0]), Math.abs(scale[1] * dim[1])) : 1;
  return { ra: ((ref[0] % 360) + 360) % 360, dec: ref[1], fov };
}

// ---- on the sky ----------------------------------------------------------------

const layerName = (id) => `mine-${id}`;

function addLayer(rec) {
  if (!aladin || !A) return;
  if (!urls.has(rec.id)) urls.set(rec.id, URL.createObjectURL(rec.blob));
  const layer = A.image(urls.get(rec.id), {
    name: rec.name,
    imgFormat: rec.format,
    opacity: rec.opacity,
    ...(rec.wcs ? { wcs: { NAXIS: 2, ...rec.wcs } } : {}),
    successCallback: () => {
      // A JPEG/PNG's AVM is read by Aladin: keep its centre for Go to.
      if (!rec.wcs && Number.isFinite(layer.ra)) { rec.ra = layer.ra; rec.dec = layer.dec; rec.fov = layer.fov || rec.fov; saveImage(rec); }
    },
    errorCallback: () => message(`${rec.name} couldn’t be put on the sky.`),
  });
  aladin.setOverlayImageLayer(layer, layerName(rec.id));
}

function removeLayer(rec) {
  try { aladin?.removeImageLayer(layerName(rec.id)); } catch { /* not there */ }
}

/** Put the shown images back on top (after the sky survey's own layers were changed). */
export function restackImages() {
  for (const rec of images) if (rec.shown) { removeLayer(rec); addLayer(rec); }
}

function setOpacity(rec, v) {
  rec.opacity = v;
  try { aladin?.getOverlayImageLayer(layerName(rec.id))?.setOpacity(v); } catch { /* not shown */ }
}

// ---- the list -------------------------------------------------------------------

function message(text) {
  const box = $('#image-msg');
  if (!box) return;
  box.textContent = text || '';
  box.hidden = !text;
}

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'class') n.className = v;
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...kids.filter((k) => k != null));
  return n;
}

function renderList() {
  const list = $('#image-list');
  if (!list) return;
  list.hidden = !images.length;
  list.replaceChildren(...images.map((rec) => {
    const opacity = el('input', {
      type: 'range', min: '0.1', max: '1', step: '0.05', value: String(rec.opacity),
      'aria-label': `How strongly ${rec.name} shows over the sky`, title: 'How strongly it shows over the sky',
      disabled: !rec.shown,
      oninput: (e) => setOpacity(rec, Number(e.target.value)),
      onchange: () => saveImage(rec),
    });
    return el('li', { class: rec.shown ? '' : 'off' },
      el('label', { class: 'image-name', title: rec.size ? `${rec.name} · ${rec.size} pixels` : rec.name },
        el('input', {
          type: 'checkbox', checked: rec.shown, 'aria-label': `Show ${rec.name}`,
          onchange: (e) => { rec.shown = e.target.checked; if (rec.shown) addLayer(rec); else removeLayer(rec); saveImage(rec); renderList(); },
        }),
        el('span', {}, rec.name)),
      opacity,
      el('button', {
        type: 'button', class: 'ghost small', title: `Go to ${rec.name} on the sky`, 'aria-label': `Go to ${rec.name}`,
        onclick: () => {
          if (!rec.shown) { rec.shown = true; addLayer(rec); saveImage(rec); renderList(); }
          if (Number.isFinite(rec.ra)) goTo(rec.ra, rec.dec, rec.fov * 1.3);
        },
      }, 'Go to'),
      el('button', {
        type: 'button', class: 'ghost small', title: `Remove ${rec.name} from this browser`, 'aria-label': `Remove ${rec.name}`,
        onclick: () => {
          removeLayer(rec);
          URL.revokeObjectURL(urls.get(rec.id));
          urls.delete(rec.id);
          images = images.filter((x) => x !== rec);
          forgetImage(rec.id);
          renderList();
        },
      }, '✕'));
  }));
}

async function addFiles(files) {
  message('');
  for (const file of files) {
    message(`Reading ${file.name}…`);
    // Let the message show before the (sometimes long) read.
    await new Promise((r) => setTimeout(r, 30));
    try {
      const rec = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, shown: true, opacity: 0.85, added: Date.now(), ...(await readImageFile(file)) };
      images.push(rec);
      await saveImage(rec);
      addLayer(rec);
      renderList();
      message('');
      goTo(rec.ra, rec.dec, rec.fov * 1.3);
    } catch (err) {
      message(err instanceof RangeError || /memory|allocation/i.test(String(err)) ? `${file.name} is too big for this browser to read.` : (err.message || String(err)));
      return;
    }
  }
}

/** Set up the Your images list. goTo(ra, dec, fov) moves the view without moving a target. */
export async function setupMyImages({ aladinLib, goTo: go }) {
  A = aladinLib;
  goTo = go;
  const input = $('#image-file');
  $('#image-add').addEventListener('click', () => input.click());
  input.addEventListener('change', () => { const files = [...input.files]; input.value = ''; addFiles(files); });
  try {
    images = (await withStore('readonly', (s) => s.getAll())) || [];
    images.sort((a, b) => a.added - b.added);
  } catch { images = []; }
  renderList();
  if (aladin) for (const rec of images) if (rec.shown) addLayer(rec);
}

/** Once the sky view is running: show the images that are switched on. */
export function attachSky(view) {
  aladin = view;
  for (const rec of images) if (rec.shown) addLayer(rec);
}
