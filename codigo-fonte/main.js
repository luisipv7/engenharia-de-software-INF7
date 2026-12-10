/* INF7 Lab 3D – aplicação principal */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { V, esc, sign, at, box, mat, cyl, disposeTree } from './util3d.js';
import { Aula13 } from './aula13.js';
import { Aula04 } from './aula04.js';
import { Aula11 } from './aula11.js';

const $ = (s) => document.querySelector(s);

class Home {
  constructor(app) { this.app = app; this.id = 'inicio'; }
  enter() {
    const A = this.app; this.root = new THREE.Group(); A.scene.add(this.root);
    const cards = [['04', 'Modelos de processo', 'Cascata, incremental, iterativo e espiral em 3D', '#58a6ff', -26], ['11', 'Máquina de teste de limites', 'Esperado × obtido com senhas de 7, 8, 20 e 21 caracteres', '#3fb950', 0], ['13', 'Metrô do Git', 'Commits, ramos, merge e conflito com terminal simulado', '#f0883e', 26]];
    this.cards = cards.map(([n, t, d, c, x]) => {
      const g = new THREE.Group();
      g.add(at(box(22, 14, 1.2, mat(c, { rough: 0.4, metal: 0.2 })), 0, 0, -0.7));
      const s = sign('Aula ' + n + ' • ' + t, 20, 5, { bg: '#0d1117', size: 34 }); s.position.set(0, 3.2, 0.01); g.add(s);
      const s2 = sign(d, 20, 6.5, { bg: '#161b22', size: 26, weight: 'normal', color: '#c9d1d9' }); s2.position.set(0, -3.1, 0.01); g.add(s2);
      g.position.set(x, 10, 0); g.userData.aula = n; g.traverse(o => o.userData.aula = n);
      this.root.add(g); return g;
    });
    const floor = at(cyl(48, 0.6, mat(0x161b22, { rough: 0.9 }), 64), 0, -0.3, 0); this.root.add(floor);
    A.flyTo(V(0, 9, 0), V(0, 18, 92), 0.01);
    A.panel('<h2>🧪 INF7 Lab 3D</h2><p class="muted">Atividades em 3D para a disciplina de Engenharia de Software. Escolha uma aula (ou clique em um cartão 3D).</p>' +
      '<button class="mission" data-go="13"><span class="ic">🚇</span><span><b>Aula 13 – Metrô do Git</b><small>Terminal simulado com o roteiro da aula: ramos, merge e conflito do prazo.txt. Funciona sem Git instalado.</small></span></button>' +
      '<button class="mission" data-go="04"><span class="ic">🌊</span><span><b>Aula 04 – Modelos de processo</b><small>Cascata, incremental, iterativo e espiral animados + desafio dos 4 cenários da apostila.</small></span></button>' +
      '<button class="mission" data-go="11"><span class="ic">🏭</span><span><b>Aula 11 – Máquina de teste de limites</b><small>Os 8 casos de teste do login: preencha o esperado, rode a máquina e encontre o defeito.</small></span></button>' +
      '<div class="tipbox">🎓 Link direto para os slides: <code>index.html?aula=13</code>, <code>?aula=04</code> ou <code>?aula=11</code>.</div>');
    document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => A.open(b.dataset.go));
  }
  pickables() { return this.cards; }
  onPick(o) { if (o.userData.aula) this.app.open(o.userData.aula); }
  tick(dt, t) { this.cards.forEach((c, i) => { c.position.y = 10 + Math.sin(t * 1.2 + i) * 0.6; c.rotation.y = Math.sin(t * 0.5 + i) * 0.12; }); }
  exit() { this.app.scene.remove(this.root); disposeTree(this.root); }
}

class App {
  constructor() {
    this.D = window.INF7;
    this.initThree();
    this.mods = { inicio: new Home(this), '04': new Aula04(this), '11': new Aula11(this), '13': new Aula13(this) };
    document.querySelectorAll('#tabs [data-go]').forEach(b => b.onclick = () => this.open(b.dataset.go));
    $('#btnHelp').onclick = () => this.help();
    $('#btnCam').onclick = () => this.cur?.reframe?.();
    window.addEventListener('keydown', e => { if (e.key === 'Escape') this.closeModal(); });
    const q = new URLSearchParams(location.search).get('aula');
    this.open(this.mods[q] ? q : 'inicio');
    $('#loading')?.remove();
  }
  initThree() {
    const stage = $('#view');
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
    stage.prepend(r.domElement);
    this.labels = new CSS2DRenderer(); this.labels.domElement.className = 'labels'; stage.insertBefore(this.labels.domElement, r.domElement.nextSibling);
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color(0x0d1320); s.fog = new THREE.Fog(0x0d1320, 160, 420);
    s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    s.add(new THREE.HemisphereLight(0xcfe3ff, 0x202833, 0.7));
    const d = new THREE.DirectionalLight(0xffffff, 1.4); d.position.set(-30, 80, 60); s.add(d);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.3, 1500);
    const c = this.controls = new OrbitControls(this.camera, r.domElement);
    c.enableDamping = true; c.dampingFactor = 0.08; c.maxPolarAngle = Math.PI * 0.49; c.minDistance = 4; c.maxDistance = 320; c.screenSpacePanning = true;
    c.addEventListener('start', () => { this.camTween = null; });
    this.ray = new THREE.Raycaster(); this.ndc = new THREE.Vector2(); this.clock = new THREE.Clock();
    const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; r.setSize(w, h); this.labels.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); };
    this.resize = resize; window.addEventListener('resize', resize); new ResizeObserver(resize).observe(stage); resize();
    let down = null; const el = r.domElement;
    el.addEventListener('pointerdown', e => down = { x: e.clientX, y: e.clientY });
    el.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) this.click(e); down = null; });
    el.addEventListener('pointermove', e => { this.move = e; });
    this.loop();
  }
  loop() {
    requestAnimationFrame(() => this.loop());
    const dt = Math.min(this.clock.getDelta(), 0.05), t = this.clock.elapsedTime;
    if (this.camTween) {
      const k = this.camTween; k.k = Math.min(1, k.k + dt / k.dur); const e = 1 - Math.pow(1 - k.k, 3);
      this.camera.position.lerpVectors(k.p0, k.p1, e); this.controls.target.lerpVectors(k.t0, k.t1, e);
      if (k.k >= 1) this.camTween = null;
    }
    if (this.move) { this.hover(this.move); this.move = null; }
    this.cur?.tick?.(dt, t);
    this.controls.update();
    this.renderer.render(this.scene, this.camera); this.labels.render(this.scene, this.camera);
  }
  flyTo(target, pos, dur = 0.9) {
    if (dur <= 0.02) { this.camera.position.copy(pos); this.controls.target.copy(target); this.camTween = null; return; }
    this.camTween = { p0: this.camera.position.clone(), t0: this.controls.target.clone(), p1: pos.clone(), t1: target.clone(), k: 0, dur };
  }
  pick(e) {
    const objs = this.cur?.pickables?.() || []; if (!objs.length) return null;
    const rc = this.renderer.domElement.getBoundingClientRect();
    this.ndc.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    const h = this.ray.intersectObjects(objs, true).find(x => { for (let o = x.object; o; o = o.parent) if (!o.visible) return false; return true; });
    return h || null;
  }
  click(e) { const h = this.pick(e); if (h) this.cur?.onPick?.(h.object, h); }
  hover(e) {
    const h = this.pick(e), tip = $('#tip');
    const label = h && this.cur?.hoverText?.(h.object);
    this.renderer.domElement.style.cursor = h ? 'pointer' : 'grab';
    if (label) { const rc = $('#view').getBoundingClientRect(); tip.textContent = label; tip.hidden = false; tip.style.left = (e.clientX - rc.left + 14) + 'px'; tip.style.top = (e.clientY - rc.top + 12) + 'px'; }
    else tip.hidden = true;
  }
  open(id) {
    this.cur?.exit?.(); this.closeModal();
    this.cur = this.mods[id];
    document.body.dataset.aula = id;
    document.querySelectorAll('#tabs [data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === id));
    const u = new URL(location.href); if (id === 'inicio') u.searchParams.delete('aula'); else u.searchParams.set('aula', id); history.replaceState(null, '', u);
    this.cur.enter();
    setTimeout(() => this.resize(), 30);
  }
  label(txt, cls = 'lbl') { const d = document.createElement('div'); d.className = cls; d.innerHTML = txt; return new CSS2DObject(d); }
  panel(html, root = '#panel') {
    const el = $(root); el.innerHTML = html;
    el.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', (ev) => { ev.preventDefault(); this.cur?.act?.(b.dataset.act, b); }));
    return el;
  }
  toast(msg, kind = 'info', ms = 3800) {
    const t = document.createElement('div'); t.className = 'toast ' + kind; t.innerHTML = msg; $('#toasts').appendChild(t);
    setTimeout(() => t.classList.add('out'), ms); setTimeout(() => t.remove(), ms + 500);
  }
  modal(html, wide) {
    const m = $('#modal'); m.innerHTML = '<div class="box ' + (wide ? 'wide' : '') + '">' + html + '</div>'; m.hidden = false;
    m.querySelectorAll('[data-close]').forEach(b => b.onclick = () => this.closeModal());
    m.querySelectorAll('[data-act]').forEach(b => b.onclick = () => this.cur?.act?.(b.dataset.act, b));
    return m;
  }
  closeModal() { $('#modal').hidden = true; }
  help() {
    this.modal('<h2>Como usar</h2><ul><li><b>Girar:</b> arraste • <b>Zoom:</b> rodinha ou pinça • <b>Mover:</b> botão direito ou dois dedos • 🎥 reenquadra a cena.</li>' +
      '<li><b>Aula 13:</b> digite os comandos no terminal (↑ repete o anterior). O botão 📋 ao lado de cada etapa cola o comando para você. Clique numa estação do metrô para ver o commit.</li>' +
      '<li><b>Aula 04:</b> clique em ▶ para animar cada modelo e responda ao desafio dos cenários.</li>' +
      '<li><b>Aula 11:</b> preencha o resultado <b>esperado</b> de cada caso de teste antes de rodar a máquina.</li></ul>' +
      '<p class="muted">Nada é enviado para a internet; tudo roda no navegador.</p><div class="btns"><button class="pri" data-close>Entendi</button></div>');
  }
}

window.addEventListener('DOMContentLoaded', () => {
  try {
    const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) throw new Error('WebGL indisponível');
    window.INF7LAB = new App();
  } catch (err) {
    console.error(err);
    const l = document.getElementById('loading'); if (l) l.innerHTML = '<div class="box"><h2>Não foi possível abrir o 3D</h2><p>' + esc(err.message) + '. Use um navegador atualizado (Chrome, Edge ou Firefox).</p></div>';
  }
});
