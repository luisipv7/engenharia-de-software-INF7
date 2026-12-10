/* Aula 04 – Modelos de processo em 3D */
import * as THREE from 'three';
import { V, esc, mat, box, cyl, at, sign, disposeTree, easeInOut } from './util3d.js';

const X = { cascata: -78, incremental: -26, iterativo: 26, espiral: 78 };

export class Aula04 {
  constructor(app) { this.app = app; this.id = '04'; }
  enter() {
    const A = this.app; this.M = A.D.modelos; this.C = A.D.cenarios;
    this.root = new THREE.Group(); A.scene.add(this.root);
    this.anims = []; this.sel = null; this.resp = {};
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 500), mat(0x121a24, { rough: 0.95 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.5; this.root.add(floor);
    this.islands = {};
    for (const m of this.M) {
      const g = new THREE.Group(); g.position.x = X[m.id]; this.root.add(g); this.islands[m.id] = g;
      g.add(at(cyl(23, 1, mat(m.cor, { rough: 0.8, opacity: 0.25 }), 48), 0, -0.4, 0));
      const s = sign(m.nome, 18, 4, { bg: '#0d1117', border: m.cor, size: 54, color: m.cor }); s.position.set(0, 30, -8); g.add(s); g.userData.title = s;
      g.userData.model = m.id; g.traverse(o => o.userData.model = m.id);
    }
    this.buildCascata(); this.buildIncremental(); this.buildIterativo(); this.buildEspiral();
    this.root.traverse(o => { if (!o.userData.model) { let p = o; while (p && !p.userData.model) p = p.parent; if (p) o.userData.model = p.userData.model; } });
    this.isLabels = {};
    for (const [id, g] of Object.entries(this.islands)) { const arr = []; g.traverse(o => { if (o.isCSS2DObject) arr.push(o); }); this.isLabels[id] = arr; }
    this.reframe(0.01);
    this.render();
  }
  showLabels(id) { for (const [k, arr] of Object.entries(this.isLabels || {})) arr.forEach(l => { l.visible = k === id; if (!l.visible) l.element.style.display = 'none'; }); }
  exit() { this.app.scene.remove(this.root); disposeTree(this.root); }

  /* ---------------- Cascata ---------------- */
  buildCascata() {
    const g = this.islands.cascata, m = this.M[0];
    this.steps = m.fases.map((f, i) => {
      const top = 19 - i * 3.8, x = -15 + i * 7.4;
      const b = at(box(7.2, top, 11, mat(new THREE.Color(m.cor).offsetHSL(0, -0.1, -0.12 + i * 0.03), { rough: 0.5 })), x, top / 2, 0);
      g.add(b);
      const s = sign(f, 7, 2.2, { bg: '#0d1117', size: 22 }); s.position.set(x, top - 1.6, 5.56); g.add(s);
      return { x, top };
    });
    // água
    const pts = [];
    this.steps.forEach((s, i) => { pts.push(V(s.x - 3.4, s.top + 0.35, 0)); pts.push(V(s.x + 3.2, s.top + 0.35, 0)); if (i < this.steps.length - 1) pts.push(V(s.x + 3.9, (s.top + this.steps[i + 1].top) / 2, 0)); });
    pts.push(V(this.steps[4].x + 6, 0.5, 0));
    this.waterCurve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05);
    const n = 160, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.water = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x79c0ff, size: 0.55, transparent: true, opacity: 0.9 }));
    this.water.userData.k = Array.from({ length: n }, () => [Math.random(), (Math.random() - 0.5) * 9]);
    g.add(this.water);
    g.add(at(cyl(6, 0.6, mat(0x1f6feb, { opacity: 0.6, rough: 0.1 }), 32), this.steps[4].x + 7, 0, 0));
    this.pack = at(box(2.4, 2.4, 2.4, mat(0xe3b341, { emissive: 0xe3b341, ei: 0.25 })), this.steps[0].x, this.steps[0].top + 1.3, -3);
    g.add(this.pack);
    this.packLbl = this.app.label('📄 Projeto', 'lbl'); this.packLbl.position.set(0, 2.4, 0); this.pack.add(this.packLbl);
  }
  /* ---------------- Incremental ---------------- */
  buildIncremental() {
    const g = this.islands.incremental, m = this.M[1];
    g.add(at(box(18, 1, 13, mat(0x30363d)), 0, 0.5, 0));
    this.floors = m.incrementos.map((nome, i) => {
      const f = new THREE.Group();
      f.add(at(box(16, 4.6, 11, mat(new THREE.Color(m.cor).offsetHSL(0, 0, -0.08 + i * 0.06), { rough: 0.5 })), 0, 0, 0));
      for (let k = 0; k < 4; k++) f.add(at(box(2.2, 1.6, 0.2, mat(0xcfe8ff, { emissive: 0x79c0ff, ei: 0.4 })), -5.5 + k * 3.7, 0.4, 5.55));
      const s = sign(nome, 13, 1.8, { bg: '#0d1117', size: 22 }); s.position.set(0, -1.4, 5.62); f.add(s);
      const flag = new THREE.Group(); flag.add(at(cyl(0.1, 4, mat(0xcccccc), 8), 0, 2, 0)); flag.add(at(box(2.2, 1.3, 0.05, mat(0x3fb950, { emissive: 0x3fb950, ei: 0.5 })), 1.1, 3.4, 0));
      flag.position.set(8.5, 2.3, 4); flag.visible = false; f.add(flag); f.userData.flag = flag;
      const user = new THREE.Group(); user.add(at(cyl(0.6, 2.2, mat(0xf0883e), 12), 0, 1.1, 0)); user.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), mat(0xf2cc8f)), 0, 2.6, 0));
      user.position.set(-9.5, -2.3 + 0.0, 4 - i * 2.5); user.visible = false; f.add(user); f.userData.user = user;
      f.userData.y = 3.3 + i * 4.8; f.position.set(0, f.userData.y, 0); g.add(f);
      return f;
    });
  }
  /* ---------------- Iterativo ---------------- */
  buildIterativo() {
    const g = this.islands.iterativo;
    g.add(at(cyl(5, 4, mat(0x30363d, { metal: 0.4 }), 32), 0, 2, 0));
    this.sculpts = [
      new THREE.Mesh(new THREE.IcosahedronGeometry(6, 0), mat(0x8b949e, { rough: 0.9, flat: true })),
      new THREE.Mesh(new THREE.IcosahedronGeometry(6, 1), mat(0xd29922, { rough: 0.6 })),
      new THREE.Mesh(new THREE.IcosahedronGeometry(6, 5), mat(0xe3b341, { rough: 0.15, metal: 0.6 }))
    ];
    this.sculpts.forEach((s, i) => { s.material.flatShading = i < 2; s.material.needsUpdate = true; s.position.y = 11; s.visible = i === 0; g.add(s); });
    this.loopRing = new THREE.Mesh(new THREE.TorusGeometry(11, 0.35, 8, 64, Math.PI * 1.7), mat(0xe3b341, { emissive: 0xe3b341, ei: 0.4 }));
    this.loopRing.rotation.x = Math.PI / 2; this.loopRing.position.y = 4.5; g.add(this.loopRing);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2, 12), mat(0xe3b341, { emissive: 0xe3b341, ei: 0.4 })); this.loopRing.add(tip); tip.position.set(11 * Math.cos(Math.PI * 1.7), 11 * Math.sin(Math.PI * 1.7), 0); tip.rotation.z = Math.PI * 1.7;
    this.iterLbl = this.app.label('Rodada 1: rascunho', 'lbl big'); this.iterLbl.position.set(0, 19.5, 0); g.add(this.iterLbl);
    this.bubble = this.app.label('', 'lbl bubble'); this.bubble.position.set(10, 15, 3); g.add(this.bubble); this.bubble.visible = false;
  }
  /* ---------------- Espiral ---------------- */
  buildEspiral() {
    const g = this.islands.espiral, m = this.M[3];
    const cols = [0x58a6ff, 0xf85149, 0x3fb950, 0xe3b341];
    m.quadrantes.forEach((q, i) => {
      const s = new THREE.Mesh(new THREE.CircleGeometry(20, 24, i * Math.PI / 2, Math.PI / 2), mat(cols[i], { opacity: 0.35, rough: 0.9, side: THREE.DoubleSide }));
      s.rotation.x = -Math.PI / 2; s.position.y = 0.15; g.add(s);
      const a = i * Math.PI / 2 + Math.PI / 4;
      const l = this.app.label(esc(q), 'lbl quad'); l.element.style.borderColor = '#' + new THREE.Color(cols[i]).getHexString(); l.position.set(Math.cos(a) * 17, 1, -Math.sin(a) * 17); g.add(l);
    });
    const pts = []; this.turns = 3;
    for (let k = 0; k <= 360; k++) { const t = k / 360 * this.turns, ang = t * Math.PI * 2, r = 3 + t * 4.5; pts.push(V(Math.cos(ang) * r, 1 + t * 7, -Math.sin(ang) * r)); }
    this.spiral = new THREE.CatmullRomCurve3(pts);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(this.spiral, 400, 0.35, 8, false), mat(0xf85149, { emissive: 0xf85149, ei: 0.3 })));
    this.marker = at(new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 14), mat(0xffffff, { emissive: 0xffffff, ei: 0.6 })), pts[0].x, pts[0].y, pts[0].z); g.add(this.marker);
    this.protos = new THREE.Group(); g.add(this.protos);
    this.spLbl = this.app.label('Volta 1', 'lbl big'); this.spLbl.position.set(0, 25, 0); g.add(this.spLbl);
  }

  /* ---------------- animações ---------------- */
  play(id) {
    this.anims = this.anims.filter(a => a.id !== id);
    if (id === 'cascata') { this.changeReq = false; this.anims.push({ id, t: 0, dur: 10 }); }
    if (id === 'incremental') { this.floors.forEach(f => { f.visible = false; f.userData.flag.visible = false; f.userData.user.visible = false; }); this.anims.push({ id, t: 0, dur: 9 }); }
    if (id === 'iterativo') this.anims.push({ id, t: 0, dur: 10 });
    if (id === 'espiral') { this.protos.clear(); this.anims.push({ id, t: 0, dur: 14, lastQ: -1 }); }
    this.focus(id);
  }
  mudanca() {
    const a = this.anims.find(x => x.id === 'cascata');
    const fase = a ? Math.min(4, Math.floor(a.t / a.dur * 5)) : 4;
    this.app.toast('⚠️ Mudança de requisito na fase <b>' + esc(this.M[0].fases[fase]) + '</b>: é preciso voltar e refazer ' + fase + ' fase(s). Na cascata, quanto mais tarde a mudança, mais caro.', 'warn', 6500);
    this.anims = this.anims.filter(x => x.id !== 'cascata');
    this.anims.push({ id: 'volta', t: 0, dur: 2.5, from: fase });
    this.focus('cascata');
  }
  tick(dt, t) {
    // água contínua
    if (this.water) {
      const a = this.water.geometry.attributes.position;
      this.water.userData.k.forEach((k, i) => { k[0] = (k[0] + dt * 0.18) % 1; const p = this.waterCurve.getPoint(k[0]); a.setXYZ(i, p.x, p.y, p.z + k[1]); });
      a.needsUpdate = true;
    }
    if (this.loopRing) this.loopRing.rotation.z += dt * 0.6;
    for (const a of [...this.anims]) {
      a.t += dt; const k = Math.min(1, a.t / a.dur);
      if (a.id === 'cascata') {
        const f = k * 5, i = Math.min(4, Math.floor(f)), s = this.steps[i], fr = f - i;
        const nxt = this.steps[Math.min(4, i + 1)];
        const x = fr < 0.75 ? s.x : THREE.MathUtils.lerp(s.x, nxt.x, (fr - 0.75) / 0.25);
        const y = fr < 0.75 ? s.top + 1.3 : THREE.MathUtils.lerp(s.top, nxt.top, (fr - 0.75) / 0.25) + 1.3;
        this.pack.position.set(x, y, -3); this.packLbl.element.textContent = '📄 ' + this.M[0].fases[i];
      }
      if (a.id === 'volta') {
        const s0 = this.steps[a.from], s1 = this.steps[0];
        const e = easeInOut(k);
        this.pack.position.set(THREE.MathUtils.lerp(s0.x, s1.x, e), THREE.MathUtils.lerp(s0.top, s1.top, e) + 1.3 + Math.sin(e * Math.PI) * 6, -3);
        this.packLbl.element.textContent = '↩️ voltando aos requisitos…';
        this.pack.material.color.set(0xf85149);
        if (k >= 1) { this.pack.material.color.set(0xe3b341); this.packLbl.element.textContent = '📄 Requisitos (de novo!)'; }
      }
      if (a.id === 'incremental') {
        this.floors.forEach((f, i) => {
          const k0 = i / 3, k1 = (i + 0.7) / 3;
          if (k < k0) { f.visible = false; return; }
          f.visible = true;
          const e = easeInOut(Math.min(1, (k - k0) / (k1 - k0)));
          f.position.y = f.userData.y + (1 - e) * 22;
          const done = k >= k1; f.userData.flag.visible = done; f.userData.user.visible = done;
        });
      }
      if (a.id === 'iterativo') {
        const r = Math.min(2, Math.floor(k * 3)), fr = k * 3 - r;
        this.sculpts.forEach((s, i) => s.visible = i === r);
        this.sculpts[r].rotation.y += dt * 0.8;
        const sc = r === 0 ? 1 : 1 + 0.08 * Math.sin(fr * Math.PI); this.sculpts[r].scale.setScalar(sc);
        this.iterLbl.element.textContent = this.M[2].iteracoes[r];
        const fb = ['👤 “Os botões estão pequenos e não acho a agenda da semana.”', '👤 “Melhorou! Falta avisar quando houver choque de horário.”', '👤 “Agora sim, está fácil de usar.”'];
        this.bubble.visible = fr > 0.45; this.bubble.element.textContent = fb[r];
      }
      if (a.id === 'espiral') {
        const p = this.spiral.getPoint(k); this.marker.position.copy(p);
        const turn = Math.min(this.turns, Math.floor(k * this.turns) + 1);
        const q = Math.floor(((k * this.turns) % 1) * 4);
        this.spLbl.element.textContent = 'Volta ' + turn + ' • ' + this.M[3].quadrantes[q];
        const key = turn * 4 + q;
        if (q === 1 && a.lastQ !== key) {
          a.lastQ = key;
          const pr = at(box(1.6 + turn * 0.6, 1.6 + turn * 0.6, 1.6 + turn * 0.6, mat(0xf85149, { emissive: 0xf85149, ei: 0.3 })), p.x, p.y + 2.5, p.z);
          this.protos.add(pr);
          const l = this.app.label('🧪 protótipo ' + turn, 'lbl small'); l.position.set(0, 2, 0); pr.add(l);
        }
      }
      if (k >= 1) this.anims.splice(this.anims.indexOf(a), 1);
    }
  }

  focus(id) {
    const x = X[id]; this.showLabels(id);
    this.app.flyTo(V(x, 12, 0), V(x + 6, 30, 58));
    this.sel = id; this.render();
  }
  reframe(dur = 0.9) { this.app.flyTo(V(0, 8, 0), V(0, 92, 205), dur); this.sel = null; this.showLabels(null); if (dur > 0.02) this.render(); }
  pickables() { return Object.values(this.islands); }
  hoverText(o) { const m = this.M.find(x => x.id === o.userData.model); return m ? m.nome + ' – clique para ver' : null; }
  onPick(o) { if (o.userData.model) this.focus(o.userData.model); }

  render() {
    const m = this.M.find(x => x.id === this.sel);
    const nAns = Object.keys(this.resp).length, nOk = Object.values(this.resp).filter(Boolean).length;
    this.app.panel('<h2>🌊 Aula 04 – Modelos de processo</h2>' +
      '<div class="seg four">' + this.M.map(x => '<button data-act="sel" data-id="' + x.id + '" class="' + (this.sel === x.id ? 'on' : '') + '" style="--c:' + x.cor + '">' + x.nome + '</button>').join('') + '</div>' +
      '<div class="btns"><button data-act="todos">👁️ Ver todos</button><button data-act="matriz">📊 Matriz comparativa</button></div>' +
      (m ? '<div class="card" style="border-color:' + m.cor + '"><h3 style="color:' + m.cor + '">' + m.nome + '</h3><p>' + esc(m.resumo) + '</p><table class="kv">' +
        [['Sequência', m.sequencia], ['Mudanças', m.mudancas], ['Riscos', m.riscos], ['Entrega', m.entrega]].map(([k, v]) => '<tr><th>' + k + '</th><td>' + esc(v) + '</td></tr>').join('') + '</table>' +
        '<div class="btns"><button class="pri" data-act="play">▶ Animar</button>' + (m.id === 'cascata' ? '<button data-act="mudanca">⚠️ Mudança de requisito!</button>' : '') + '</div></div>'
        : '<p class="muted">Clique em um modelo (aqui ou no 3D) e depois em ▶ Animar.</p>') +
      '<h4>Desafio: qual modelo para cada cenário? <span class="pill">' + nOk + '/' + this.C.length + '</span></h4>' +
      this.C.map((c, i) => {
        const r = this.resp[i];
        return '<div class="cen ' + (r === true ? 'ok' : r === false ? 'bad' : '') + '"><p><b>' + (i + 1) + '.</b> ' + esc(c.txt) + '</p><div class="opts">' +
          this.M.map(x => '<button data-act="resp" data-i="' + i + '" data-id="' + x.id + '" class="' + (r != null && x.id === c.r ? 'right' : '') + (this.lastPick?.[i] === x.id && r === false ? ' wrong' : '') + '">' + x.nome + '</button>').join('') + '</div>' +
          (r != null ? '<small>' + (r ? '✅ ' : '❌ Resposta: <b>' + esc(this.M.find(x => x.id === c.r).nome) + '</b>. ') + esc(c.pista) + '</small>' : '') + '</div>';
      }).join('') +
      (nAns === this.C.length ? '<div class="done">Resultado: ' + nOk + ' de ' + this.C.length + '</div><div class="btns"><button data-act="refazer">↺ Refazer desafio</button></div><details open><summary>Exercício de fixação</summary><p>' + esc(this.app.D.fixacao04) + '</p></details>' : ''));
  }
  act(a, b) {
    if (a === 'sel') this.focus(b.dataset.id);
    if (a === 'todos') this.reframe();
    if (a === 'play' && this.sel) this.play(this.sel);
    if (a === 'mudanca') this.mudanca();
    if (a === 'matriz') {
      this.app.modal('<h2>📊 Matriz comparativa</h2><table class="mat"><tr><th>Modelo</th><th>Sequência de trabalho</th><th>Abertura a mudanças</th><th>Tratamento de riscos</th><th>Entregas</th></tr>' +
        this.M.map(m => '<tr><td style="color:' + m.cor + '"><b>' + m.nome + '</b></td><td>' + esc(m.sequencia) + '</td><td>' + esc(m.mudancas) + '</td><td>' + esc(m.riscos) + '</td><td>' + esc(m.entrega) + '</td></tr>').join('') +
        '</table><div class="btns"><button class="pri" data-close>Fechar</button></div>', true);
    }
    if (a === 'resp') {
      const i = +b.dataset.i; if (this.resp[i] != null) return;
      const ok = b.dataset.id === this.C[i].r; this.resp[i] = ok; (this.lastPick = this.lastPick || {})[i] = b.dataset.id;
      this.app.toast(ok ? '✅ Isso!' : '❌ Não foi dessa vez.', ok ? 'ok' : 'warn', 1800);
      this.focus(this.C[i].r);
    }
    if (a === 'refazer') { this.resp = {}; this.lastPick = {}; this.render(); }
  }
}
