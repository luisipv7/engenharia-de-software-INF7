/* Aula 11 – Máquina de teste de limites */
import * as THREE from 'three';
import { V, esc, mat, box, cyl, at, sign, canvasTex, text, wrap, disposeTree, easeInOut } from './util3d.js';

const GX = [-16, 4, 24];          // posição dos portões
const START = -42, END = 44;

export class Aula11 {
  constructor(app) { this.app = app; this.id = '11'; }
  enter() {
    const A = this.app; this.L = A.D.login;
    this.root = new THREE.Group(); A.scene.add(this.root);
    this.esp = this.esp || {}; this.obt = {}; this.corrigido = false; this.queue = []; this.running = null; this.rodada = 1;
    this.build();
    this.reframe(0.01);
    this.render();
  }
  exit() { this.app.scene.remove(this.root); disposeTree(this.root); this.queue = []; this.running = null; }

  /* ---------------- regra do sistema testado ---------------- */
  sistema(c) {
    if (!c.usuario || !c.senha) return { r: 'Preencha os campos obrigatórios', gate: 0 };
    const n = c.senha.length, max = this.corrigido ? 20 : 21;   // defeito: limite superior 21
    if (n < 8 || n > max) return { r: 'Tamanho inválido', gate: 1 };
    if (c.conta && c.correta) return { r: 'Acesso liberado', gate: 3 };
    return { r: 'Credenciais inválidas', gate: 2 };
  }

  build() {
    const R = this.root;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(700, 400), mat(0x121a24, { rough: 0.95 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.5; R.add(floor);
    // esteira
    this.beltTex = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#20252c'; g.fillRect(0, 0, w, h); g.fillStyle = '#2d333b'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 14, h); });
    this.beltTex.wrapS = THREE.RepeatWrapping; this.beltTex.repeat.set(12, 1);
    const belt = at(box(END - START + 8, 1.2, 8, mat(0xffffff, { map: this.beltTex, rough: 0.8 })), (START + END) / 2, 3, 0);
    R.add(belt);
    for (let x = START - 3; x <= END + 3; x += 6) { const r = cyl(0.7, 8.4, mat(0x8b949e, { metal: 0.8, rough: 0.3 }), 16); r.rotation.x = Math.PI / 2; r.position.set(x, 2.3, 0); R.add(r); }
    for (const x of [START - 2, (START + END) / 2, END + 2]) for (const z of [-3.6, 3.6]) R.add(at(box(0.8, 2.6, 0.8, mat(0x30363d, { metal: 0.6 })), x, 1.1, z));
    // portões
    const names = ['1. Campos obrigatórios', '2. Tamanho da senha (8 a 20)', '3. Autenticação'];
    this.gates = GX.map((x, i) => {
      const g = new THREE.Group(); g.position.x = x;
      const gm = mat(0x3a4250, { metal: 0.6, rough: 0.35 });
      g.add(at(box(1.2, 12, 1.2, gm), 0, 6, -5)); g.add(at(box(1.2, 12, 1.2, gm), 0, 6, 5)); g.add(at(box(1.6, 1.6, 11.2, gm), 0, 12.4, 0));
      const lamp = at(new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 14), mat(0x555555, { emissive: 0x000000 })), 0, 14.2, 0); g.add(lamp); g.userData.lamp = lamp;
      const scan = new THREE.Mesh(new THREE.PlaneGeometry(10, 9), new THREE.MeshBasicMaterial({ color: 0x58a6ff, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false }));
      scan.rotation.y = Math.PI / 2; scan.position.y = 7.6; g.add(scan); g.userData.scan = scan;
      const s = sign(names[i], 11, 2.4, { bg: '#0d1117', border: '#58a6ff', size: 24 }); s.position.set(0, 16.6, 0); g.add(s);
      // rampa de rejeição
      const ramp = at(box(5, 0.4, 7, mat(0x5a1a1a, { rough: 0.6 })), 0, 1, 8.5); ramp.rotation.x = 0.35; g.add(ramp);
      R.add(g); return g;
    });
    // tela de saída
    this.scrTex = canvasTex(640, 360, (g) => { g.fillStyle = '#0d1117'; g.fillRect(0, 0, 640, 360); });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({ map: this.scrTex, toneMapped: false }));
    scr.position.set(END - 3, 12.5, -9); scr.rotation.y = -0.2; R.add(scr);
    const frame = at(box(16.6, 9.6, 0.6, mat(0x111418)), END - 3, 12.5, -9.35); frame.rotation.y = -0.2; R.add(frame);
    R.add(at(box(1, 8, 1, mat(0x30363d)), END - 3, 4, -9.6));
    this.screen(['Saída do sistema', '', 'Aguardando caso de teste…']);
    // pilha de caixas no início
    for (let i = 0; i < 3; i++) R.add(at(box(4, 4, 4, mat(0x6b4a2f, { rough: 0.8 })), START - 6, 2 + i * 4.1, -10 + (i % 2) * 2));
    // régua de limites
    this.ruler = new THREE.Group(); this.ruler.position.set(-30, 0.2, 20); R.add(this.ruler);
    this.cells = [];
    for (let n = 0; n <= 25; n++) {
      const ok = n >= 8 && n <= 20, edge = [7, 8, 20, 21].includes(n);
      const c = at(box(2.2, ok ? 2 : 1, 3, mat(ok ? 0x2ea043 : 0x6e7681, { emissive: edge ? 0xe3b341 : 0x000000, ei: edge ? 0.35 : 0 })), n * 2.4, ok ? 1 : 0.5, 0);
      this.ruler.add(c); this.cells.push(c);
      if (n % 1 === 0) { const l = this.app.label(String(n), 'lbl tiny' + (edge ? ' edge' : '')); l.position.set(n * 2.4, -0.2, 2.6); this.ruler.add(l); }
    }
    const rl = this.app.label('Régua de limites: tamanho da senha (verde = válido pela regra)', 'lbl'); rl.position.set(30, 4.5, 0); this.ruler.add(rl);
    this.marker = new THREE.Mesh(new THREE.ConeGeometry(1, 2.4, 16), mat(0xe3b341, { emissive: 0xe3b341, ei: 0.6 })); this.marker.rotation.x = Math.PI; this.marker.visible = false; this.ruler.add(this.marker);
    this.crate = null;
  }
  screen(lines, color = '#e6edf3', bg = '#0d1117') {
    const g = this.scrTex.userData.ctx; g.fillStyle = bg; g.fillRect(0, 0, 640, 360);
    lines.forEach((l, i) => i === 0 ? text(g, l, 320, 50, 30, '#8b949e') : wrap(g, l, 320, 110 + i * 48, 590, 44, i === 2 ? 40 : 30, color));
    this.scrTex.needsUpdate = true;
  }
  makeCrate(c) {
    const tex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#b07d48'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a5230'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
      text(g, c.id, w / 2, 60, 46, '#2b1a0c');
      wrap(g, c.senha ? 'senha: ' + c.senha.length + ' caract.' : 'campos vazios', w / 2, 140, 220, 34, 30, '#2b1a0c');
      wrap(g, c.usuario || '(sem usuário)', w / 2, 205, 230, 30, 24, '#3d2814', 'center', 'normal');
    });
    const m = mat(0xffffff, { map: tex, rough: 0.8 });
    const b = box(5, 5, 5, m); b.position.set(START, 6.1, 0);
    this.root.add(b); return b;
  }

  /* ---------------- execução ---------------- */
  run(ids) {
    const falta = ids.filter(id => !this.esp[id]);
    if (falta.length) { this.app.toast('✍️ Preencha o resultado <b>esperado</b> de ' + falta.join(', ') + ' antes de executar. Sem esperado, não há teste!', 'warn', 5200); this.render(); return; }
    this.queue.push(...ids.filter(id => !this.queue.includes(id)));
    if (!this.running) this.next();
  }
  next() {
    const id = this.queue.shift();
    if (!id) { this.running = null; this.render(); this.summary(); return; }
    const c = this.L.casos.find(x => x.id === id);
    const res = this.sistema(c);
    if (this.crate) { this.root.remove(this.crate); disposeTree(this.crate); }
    this.crate = this.makeCrate(c);
    this.gates.forEach(g => { g.userData.lamp.material.color.set(0x555555); g.userData.lamp.material.emissive.set(0x000000); });
    const n = c.senha.length;
    this.marker.visible = true; this.marker.position.set(n * 2.4, 4.6, 0);
    this.screen(['Saída do sistema', c.id + ' • ' + c.cenario, 'Processando…'], '#c9d1d9');
    this.running = { c, res, t: 0, phase: 0 };
    this.render();
  }
  tick(dt) {
    this.beltTex.offset.x -= dt * (this.running ? 0.9 : 0.15);
    const R = this.running; if (!R) return;
    R.t += dt;
    const speed = 24, cr = this.crate;
    const stopX = R.res.gate < 3 ? GX[R.res.gate] : END;
    // passa pelos portões até o de parada
    if (R.phase === 0) {
      cr.position.x = Math.min(stopX, START + R.t * speed);
      GX.forEach((gx, i) => {
        if (i < (R.res.gate < 3 ? R.res.gate : 3) && cr.position.x >= gx && !R['g' + i]) { R['g' + i] = true; this.lamp(i, true, this.corrigido === false && i === 1 && R.c.senha.length === 21); }
      });
      if (cr.position.x >= stopX) { R.phase = 1; R.t = 0; if (R.res.gate < 3) this.lamp(R.res.gate, false); }
    } else if (R.phase === 1) {
      const k = Math.min(1, R.t / 0.9);
      if (R.res.gate < 3) { cr.position.z = easeInOut(k) * 9; cr.position.y = 6.1 - easeInOut(k) * 4.5; cr.rotation.x = k * 0.5; }
      else cr.position.y = 6.1 + Math.sin(k * Math.PI) * 2;
      if (k >= 1) {
        const ok = R.res.r === 'Acesso liberado';
        this.screen(['Saída do sistema', R.c.id + ' • ' + R.c.cenario, (ok ? '✅ ' : '⛔ ') + R.res.r], ok ? '#3fb950' : '#ff7b72');
        this.obt[R.c.id] = R.res.r;
        R.phase = 2; R.t = 0; this.render();
      }
    } else if (R.t > 1.1) this.next();
  }
  lamp(i, pass, sneaky) {
    const l = this.gates[i].userData.lamp.material, col = pass ? (sneaky ? 0xe3b341 : 0x3fb950) : 0xf85149;
    l.color.set(col); l.emissive.set(col); l.emissiveIntensity = 0.9;
    this.gates[i].userData.scan.material.color.set(col); this.gates[i].userData.scan.material.opacity = 0.18;
  }
  summary() {
    const ids = this.L.casos.map(c => c.id);
    if (!ids.every(id => this.obt[id])) return;
    const st = ids.map(id => this.esp[id] === this.obt[id]);
    const fails = ids.filter((id, i) => !st[i]);
    const bug = !this.corrigido && this.esp['CT-08'] === 'Tamanho inválido';
    this.app.modal('<h2>📋 Resultado da rodada ' + this.rodada + '</h2><p><b>' + (ids.length - fails.length) + '</b> aprovado(s) • <b>' + fails.length + '</b> falha(s)' + (fails.length ? ': ' + fails.join(', ') : '') + '</p>' +
      (bug ? '<div class="bugbox"><h3>🐞 Defeito encontrado no CT-08!</h3><p>A regra diz que a senha deve ter <b>no máximo 20 caracteres</b>, mas o sistema aceitou 21. No código, o limite superior foi escrito errado:</p><pre class="code del">' + esc(this.L.codigoDefeito) + '</pre><p>Esse é um erro típico de valor-limite: um teste com 12 caracteres nunca o revelaria.</p><div class="btns"><button class="pri" data-act="corrigir">🔧 Corrigir e rodar o teste de regressão</button></div></div>'
        : this.corrigido && !fails.length ? '<div class="done">✅ Teste de regressão: todos os casos passaram com o código corrigido.</div><pre class="code add">' + esc(this.L.codigoCorrigido) + '</pre>'
          : fails.length ? '<p class="warnbox">Quando um teste falha, primeiro confira se o <b>esperado</b> segue a regra: <i>' + esc(this.L.regra) + '</i> Se seguir, a falha aponta um defeito no sistema.</p>' : '') +
      '<details><summary>Exercício de fixação</summary><p>' + esc(this.L.fixacao) + '</p></details><div class="btns"><button data-close>Fechar</button><button data-act="csv">⬇️ Baixar matriz (.csv)</button></div>', true);
  }

  reframe(dur = 0.9) { this.app.flyTo(V(0, 5, 4), V(-2, 56, 112), dur); }
  pickables() { return []; }

  render() {
    const L = this.L, opts = L.resultados;
    const rows = L.casos.map(c => {
      const o = this.obt[c.id], e = this.esp[c.id], ok = o && e ? o === e : null;
      return '<tr class="' + (this.running?.c.id === c.id ? 'run' : '') + '"><td><b>' + c.id + '</b><br><small>' + esc(c.cenario) + '</small></td>' +
        '<td><small><code>' + esc(c.usuario || '(vazio)') + '</code><br>senha: <b>' + c.senha.length + '</b> caract.</small></td>' +
        '<td><select data-id="' + c.id + '"><option value="">— esperado —</option>' + opts.map(x => '<option' + (e === x ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></td>' +
        '<td>' + (o ? '<small>' + esc(o) + '</small>' : '<button class="mini" data-act="one" data-id="' + c.id + '">▶</button>') + '</td>' +
        '<td>' + (ok == null ? '' : ok ? '<span class="pass">Aprovado</span>' : '<span class="fail">Falhou</span>') + '</td></tr>';
    }).join('');
    this.app.panel('<h2>🏭 Aula 11 – Máquina de teste de limites</h2><div class="card"><b>Regra simulada:</b> ' + esc(L.regra) + '</div>' +
      '<p class="muted small">1) Escolha o resultado <b>esperado</b> de cada caso. 2) Execute a máquina. 3) Compare com o <b>obtido</b>.' + (this.corrigido ? ' <span class="pill ok">código corrigido</span>' : '') + '</p>' +
      '<table class="ct"><tr><th>Caso</th><th>Dados</th><th>Esperado</th><th>Obtido</th><th>Status</th></tr>' + rows + '</table>' +
      '<div class="btns"><button class="pri" data-act="all"' + (this.running ? ' disabled' : '') + '>▶ Executar todos</button><button data-act="limpar">↺ Limpar obtidos</button><button data-act="csv">⬇️ CSV</button></div>' +
      '<details><summary>Pré-condições e passos dos casos</summary>' + L.casos.map(c => '<p class="small"><b>' + c.id + '</b> – ' + esc(c.pre) + ' Passos: abrir a tela de login, informar usuário e senha, clicar em Entrar.</p>').join('') + '</details>');
    document.querySelectorAll('#panel select[data-id]').forEach(s => s.onchange = () => { this.esp[s.dataset.id] = s.value; this.render(); });
  }
  act(a, b) {
    if (a === 'one') this.run([b.dataset.id]);
    if (a === 'all') {
      const all = this.L.casos.map(c => c.id), busy = this.running ? [this.running.c.id] : [];
      const pend = all.filter(id => !this.obt[id] && !busy.includes(id));
      this.run(pend.length || busy.length ? pend : all);
    }
    if (a === 'limpar') { this.obt = {}; this.render(); }
    if (a === 'corrigir') { this.app.closeModal(); this.corrigido = true; this.rodada++; this.obt = {}; this.app.toast('🔧 Código corrigido: <code>senha.length &gt; 20</code>. Rodando todos os casos de novo (teste de regressão)…', 'ok', 5000); this.run(this.L.casos.map(c => c.id)); }
    if (a === 'csv') {
      const head = 'ID;Cenário;Pré-condição;Dados e passos;Esperado;Obtido;Status';
      const lines = this.L.casos.map(c => [c.id, c.cenario, c.pre, 'usuário ' + (c.usuario || '(vazio)') + ' / senha com ' + c.senha.length + ' caracteres', this.esp[c.id] || '', this.obt[c.id] || '', this.obt[c.id] && this.esp[c.id] ? (this.obt[c.id] === this.esp[c.id] ? 'Aprovado' : 'Falhou') : ''].map(x => '"' + String(x).replace(/"/g, '""') + '"').join(';'));
      const u = URL.createObjectURL(new Blob(['﻿' + [head, ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      const l = document.createElement('a'); l.href = u; l.download = 'aula11_casos_de_teste.csv'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000);
    }
  }
}
