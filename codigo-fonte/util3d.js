import * as THREE from 'three';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function mat(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, metalness: o.metal ?? 0.1, roughness: o.rough ?? 0.55, transparent: o.opacity != null, opacity: o.opacity ?? 1, map: o.map || null, side: o.side || THREE.FrontSide, depthWrite: o.depthWrite ?? true });
  if (o.emissive != null) { m.emissive.set(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
  return m;
}
export const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
export function cyl(r, h, m, seg = 24, r2) { return new THREE.Mesh(new THREE.CylinderGeometry(r, r2 ?? r, h, seg), m); }
export function at(o, x, y, z) { o.position.set(x, y, z); return o; }

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData = { canvas: c, ctx: g, draw };
  return t;
}
export function text(g, s, x, y, size = 28, color = '#fff', align = 'center', weight = 'bold', font = 'Arial, sans-serif') {
  g.font = weight + ' ' + size + 'px ' + font; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y);
}
export function wrap(g, s, x, y, maxW, lh, size = 24, color = '#fff', align = 'center', weight = 'bold') {
  g.font = weight + ' ' + size + 'px Arial, sans-serif';
  const words = String(s).split(' '); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  const y0 = y - (lines.length - 1) * lh / 2;
  lines.forEach((l, i) => text(g, l, x, y0 + i * lh, size, color, align, weight));
}
/* Placa com texto (plano) – w,h em unidades 3D */
export function sign(txt, w, h, o = {}) {
  const px = 48, k = 1.5, fs = (o.size || 40) * k;
  const tex = canvasTex(Math.round(w * px), Math.round(h * px), (g, W, H) => {
    g.fillStyle = o.bg || '#161b22'; roundRect(g, 0, 0, W, H, (o.radius ?? 16) * k); g.fill();
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = 6 * k; roundRect(g, 3 * k, 3 * k, W - 6 * k, H - 6 * k, (o.radius ?? 14) * k); g.stroke(); }
    wrap(g, txt, W / 2, H / 2, W * 0.88, fs * 1.2, fs, o.color || '#fff', 'center', o.weight || 'bold');
  });
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.userData.tex = tex;
  return mesh;
}
export function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export function disposeTree(o) {
  o.traverse(c => {
    if (c.geometry) c.geometry.dispose();
    if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
    if (c.isCSS2DObject && c.element) c.element.remove();
  });
}
export const easeInOut = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
