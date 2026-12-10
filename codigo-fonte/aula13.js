/* Aula 13 – Metrô do Git */
import * as THREE from 'three';
import { MiniGit, hasMarkers } from './minigit.js';
import { V, esc, mat, box, cyl, at, disposeTree, easeInOut } from './util3d.js';

const $ = (s) => document.querySelector(s);
const PAL = ['#58a6ff', '#f0883e', '#3fb950', '#a371f7', '#f85149', '#e3b341', '#39c5cf'];
const DX = 13, DZ = 11;

export class Aula13 {
  constructor(app) { this.app = app; this.id = '13'; this.modo = 'roteiro'; }

  enter() {
    const A = this.app;
    this.D = A.D.git;
    this.root = new THREE.Group(); A.scene.add(this.root);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 500), mat(0x111821, { rough: 0.95 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(60, -0.6, 0); this.root.add(ground);
    const grid = new THREE.GridHelper(400, 80, 0x22303f, 0x1a2430); grid.position.set(60, -0.55, 0); this.root.add(grid);
    this.graph = new THREE.Group(); this.root.add(this.graph);
    this.train = this.makeTrain(); this.root.add(this.train); this.train.visible = false;
    this.trainLbl = A.label('🚆 HEAD', 'lbl head'); this.trainLbl.position.set(0, 3.2, 0); this.train.add(this.trainLbl);
    this.pulse = [];
    this.reset();
    this.bindTerm();
    this.reframe(0.01);
  }
  exit() {
    this.app.scene.remove(this.root); disposeTree(this.root);
    $('#termIn').onkeydown = null;
  }
  reset() {
    this.git = new MiniGit();
    this.git.on((ev) => this.onGit(ev));
    this.step = 0; this.done = new Set(); this.transcript = []; this.hist = []; this.hi = 0; this.finished = false;
    $('#termOut').innerHTML = '';
    this.print('Simulador de terminal (PowerShell + Git) – INF7 Engenharia de Software\nDigite os comandos do roteiro. "help" mostra os comandos disponíveis.\n', 'sys');
    this.rebuild(); this.render();
  }

  /* ---------------- terminal ---------------- */
  prompt() { return 'PS C:\\Laboratorio' + (this.git.cwd === '~' ? '' : '\\' + this.git.cwd) + '>'; }
  bindTerm() {
    const inp = $('#termIn');
    $('#prompt').textContent = this.prompt();
    inp.onkeydown = (e) => {
      if (e.key === 'Enter') { const v = inp.value; inp.value = ''; this.exec(v); }
      else if (e.key === 'ArrowUp') { if (this.hist.length) { this.hi = Math.max(0, this.hi - 1); inp.value = this.hist[this.hi] || ''; e.preventDefault(); } }
      else if (e.key === 'ArrowDown') { this.hi = Math.min(this.hist.length, this.hi + 1); inp.value = this.hist[this.hi] || ''; e.preventDefault(); }
      else if (e.key === 'Tab') { e.preventDefault(); const st = this.D.etapas[this.step]; if (st && this.modo === 'roteiro' && !inp.value) inp.value = st.cmd; }
    };
    $('#term').onclick = (e) => { if (e.target.tagName !== 'BUTTON') inp.focus(); };
  }
  print(s, cls = '') {
    const out = $('#termOut');
    const div = document.createElement('div'); div.className = 'tl ' + cls;
    if (cls === 'diff') div.innerHTML = s.split('\n').map(l => '<span class="' + (l.startsWith('+') && !l.startsWith('+++') ? 'add' : l.startsWith('-') && !l.startsWith('---') ? 'del' : l.startsWith('@@') ? 'hunk' : '') + '">' + esc(l) + '</span>').join('\n');
    else div.textContent = s;
    out.appendChild(div); out.scrollTop = out.scrollHeight;
  }
  exec(line) {
    const v = line.trim();
    this.print(this.prompt() + ' ' + line, 'cmd');
    this.transcript.push(this.prompt() + ' ' + line);
    if (v) { this.hist.push(v); this.hi = this.hist.length; }
    if (v === 'help' || v === 'ajuda') {
      const h = 'Comandos simulados:\n  New-Item -ItemType Directory <pasta> • Set-Location <pasta> • ls • Get-Content <arq>\n  Set-Content <arq> \'texto\' • notepad <arq> (abre o editor) • clear\n  git init [-b ramo] • git status • git add <arq|.> • git commit -m "msg"\n  git switch [-c] <ramo> • git checkout [-b] <ramo> • git branch [nome]\n  git merge <ramo> • git merge --abort • git diff [--cached] • git log [--oneline] [--graph] [--all]';
      this.print(h, 'sys'); this.transcript.push(h); return;
    }
    const r = this.git.run(v);
    if (r.clear) { $('#termOut').innerHTML = ''; }
    else if (r.out) { this.print(r.out, r.err ? 'err' : r.warn ? 'warn' : r.diff ? 'diff' : r.log ? 'log' : ''); this.transcript.push(r.out); }
    $('#prompt').textContent = this.prompt();
    if (r.edit) setTimeout(() => this.editor(r.edit), 150);
    if (!r.err) this.checkStep(v);
    this.render();
  }
  paste(cmd) { const i = $('#termIn'); i.value = cmd; i.focus(); }

  editor(f) {
    const cur = this.git.files[f] ?? '';
    const conflict = hasMarkers(cur);
    this.app.modal('<h2>📝 ' + esc(f) + '</h2>' + (conflict ? '<p class="warnbox">⚠️ O arquivo tem <b>marcadores de conflito</b>. Tudo entre <code>&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD</code> e <code>=======</code> é a versão do seu ramo; entre <code>=======</code> e <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt;</code> é a do outro ramo. Apague os marcadores e deixe só a linha final aprovada.</p><p class="muted">Decisão aprovada no enunciado: <b>' + esc(this.D.versoes.decisao) + '</b></p>' : '') +
      '<textarea id="edTxt" spellcheck="false" rows="8">' + esc(cur.replace(/\n$/, '')) + '</textarea>' +
      '<div class="btns"><button data-close>Cancelar</button><button class="pri" id="edSave">💾 Salvar (Ctrl+S)</button></div>', true);
    const ta = $('#edTxt'); ta.focus();
    const save = () => {
      this.git.saveFile(f, ta.value.replace(/\r/g, ''));
      this.app.closeModal(); this.print('(arquivo ' + f + ' salvo)', 'sys'); this.transcript.push('(arquivo ' + f + ' editado e salvo: ' + ta.value.trim() + ')');
      this.checkStep(null); this.render(); $('#termIn').focus();
    };
    $('#edSave').onclick = save;
    ta.onkeydown = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } };
  }

  /* ---------------- roteiro ---------------- */
  checkStep(line) {
    if (this.modo !== 'roteiro' || this.finished) return;
    const E = this.D.etapas;
    const st = E[this.step]; if (!st) return;
    let ok = false;
    if (st.check === 'resolvido') {
      const c = (this.git.files['prazo.txt'] || '').trim();
      ok = !hasMarkers(c) && c === this.D.versoes.decisao;
      if (!ok && line && new RegExp(st.re, 'i').test(line)) { /* editor aberto, aguardando salvar */ }
      if (!ok && line == null && c && !hasMarkers(c)) this.app.toast('O arquivo foi salvo, mas a linha não segue a decisão aprovada: <b>' + esc(this.D.versoes.decisao) + '</b>', 'warn', 5000);
      if (!ok && line == null && hasMarkers(c)) this.app.toast('Ainda há marcadores de conflito no arquivo.', 'warn');
    } else if (line != null) ok = new RegExp(st.re, 'i').test(line);
    if (!ok) return;
    if (/^(set-content|sc|echo)/i.test(line || '')) {
      const m = st.cmd.match(/'([^']*)'/); const want = m ? m[1] : null; const got = (this.git.files['prazo.txt'] || '').trim();
      if (want && got !== want) this.app.toast('Atenção: o roteiro pede <b>' + esc(want) + '</b>, mas o arquivo ficou <b>' + esc(got) + '</b>.', 'warn', 5200);
    }
    this.done.add(this.step); this.step++;
    if (this.step >= E.length) { this.finished = true; this.app.toast('🏁 Roteiro concluído! Gere a evidência no painel.', 'ok', 6000); this.celebrate(); }
  }

  /* ---------------- eventos do git → 3D ---------------- */
  onGit(ev) {
    if (ev.type === 'conflict') { this.app.toast('💥 CONFLITO em ' + ev.files.join(', ') + '! As duas linhas mudaram a mesma linha do arquivo.', 'err', 5200); }
    if (ev.type === 'ff') this.app.toast('⏩ Fast-forward: o ramo só avançou, sem criar commit de mesclagem.', 'info', 4200);
    if (ev.type === 'commit' && ev.merge) this.app.toast('🤝 Commit de mesclagem criado: as duas linhas se encontraram.', 'ok', 4200);
    this.rebuild(ev);
  }
  colorOf(branch) {
    const r = this.git.repo; if (!r) return PAL[0];
    const names = Object.keys(r.lanes); const i = names.indexOf(branch);
    return PAL[(i < 0 ? 0 : i) % PAL.length];
  }
  posOf(c) { return V(c.n * DX, 0, c.lane * DZ); }

  rebuild(ev) {
    const G = this.graph;
    G.children.slice().forEach(o => { G.remove(o); disposeTree(o); });
    this.stations = []; this.pulse = [];
    const r = this.git.repo;
    if (!r) {
      const l = this.app.label('📁 ' + (this.git.cwd === '~' ? 'Nenhum repositório. Crie a pasta, entre nela e use git init.' : 'Pasta ' + this.git.cwd + ' sem repositório: use git init'), 'lbl big');
      l.position.set(0, 3, 0); G.add(l); this.train.visible = false; return;
    }
    // estações
    for (const id of r.order) {
      const c = r.commits[id], p = this.posOf(c), col = this.colorOf(c.branch);
      const st = new THREE.Group(); st.position.copy(p);
      st.add(at(cyl(2.3, 1.0, mat(col, { rough: 0.35, metal: 0.25, emissive: col, ei: 0.15 }), 32), 0, 0, 0));
      st.add(at(cyl(1.4, 1.2, mat(0xe6edf3, { rough: 0.3 }), 32), 0, 0.15, 0));
      if (c.parents.length > 1) { const ring = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.25, 10, 40), mat(0xe3b341, { emissive: 0xe3b341, ei: 0.5 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; st.add(ring); }
      st.userData.commit = id; st.traverse(o => o.userData.commit = id);
      const lb = this.app.label('<b>' + id + '</b> ' + esc(c.msg), 'lbl st'); lb.position.set(0, -1.6, 2.6); st.add(lb);
      G.add(st); this.stations.push(st);
      // trilhos para os pais
      c.parents.forEach((pid, k) => {
        const pc = r.commits[pid], a = this.posOf(pc), b = p.clone();
        const pts = a.z === b.z ? [a, b] : [a, V(a.x + DX * 0.45, 0, b.z), b];
        if (a.z !== b.z && k === 0) pts.splice(1, 1, V(b.x - DX * 0.45, 0, a.z), V(b.x - DX * 0.2, 0, b.z));
        const curve = new THREE.CatmullRomCurve3(pts.map(q => q.clone().setY(-0.1)), false, 'catmullrom', 0.1);
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.45, 10, false), mat(k === 0 ? col : this.colorOf(pc.branch), { rough: 0.4, emissive: k === 0 ? col : this.colorOf(pc.branch), ei: 0.2 }));
        G.add(tube);
      });
    }
    // placas dos ramos
    const byCommit = {};
    for (const [b, id] of Object.entries(r.branches)) (byCommit[id] = byCommit[id] || []).push(b);
    for (const [id, names] of Object.entries(byCommit)) {
      const c = r.commits[id], p = this.posOf(c);
      names.forEach((b, i) => {
        const col = this.colorOf(b);
        const hgt = 8 + i * 2.4;
        const pole = at(cyl(0.12, hgt, mat(0x8b949e), 8), p.x - 2.2, hgt / 2, p.z - 2.6); G.add(pole);
        const l = this.app.label('🏷️ ' + esc(b), 'lbl br'); l.element.style.borderColor = col; l.element.style.color = col;
        l.position.set(p.x - 2.2, hgt + 0.6, p.z - 2.6); G.add(l);
      });
    }
    // área de trabalho / conflito
    const ch = this.git.changes();
    const headId = this.git.headId();
    const lane = r.lanes[r.head] ?? 0;
    const nx = (headId ? r.commits[headId].n + 1 : 0);
    const gp = V(Math.max(nx, r.order.length) * DX, 0, lane * DZ);
    if (r.merge) {
      const g = this.ghost(gp, 0xf85149, r.merge.conflicts.length ? '💥 CONFLITO em ' + r.merge.conflicts.join(', ') + '<br><small>edite o arquivo, git add e git commit</small>' : '✅ conflito resolvido<br><small>falta o git commit</small>', r.merge.conflicts.length ? 'conf' : 'ok');
      const tp = this.posOf(r.commits[r.merge.theirs]), hp = headId ? this.posOf(r.commits[headId]) : gp;
      [tp, hp].forEach(src => { const crv = new THREE.CatmullRomCurve3([src.clone().setY(0), src.clone().lerp(gp, 0.5).setY(1.5), gp.clone().setY(0)]); G.add(new THREE.Mesh(new THREE.TubeGeometry(crv, 30, 0.22, 8, false), new THREE.MeshBasicMaterial({ color: 0xf85149, transparent: true, opacity: 0.55 }))); });
      if (r.merge.conflicts.length) this.sparks(gp);
      g.userData.merge = true;
    } else if (ch && (ch.staged.length || ch.unstaged.length || ch.untracked.length)) {
      const stagedOnly = ch.staged.length && !ch.unstaged.length && !ch.untracked.length;
      this.ghost(gp, stagedOnly ? 0x3fb950 : 0xe3b341, stagedOnly ? '📦 preparado para commit<br><small>' + ch.staged.map(x => x[1]).join(', ') + '</small>' : '✏️ alterações não preparadas<br><small>' + [...ch.unstaged.map(x => x[1]), ...ch.untracked].join(', ') + '</small>', stagedOnly ? 'ok' : 'wip');
    } else if (!headId) {
      const l = this.app.label('Repositório vazio no ramo <b>' + esc(r.head) + '</b>: crie um arquivo, git add e git commit', 'lbl big'); l.position.set(0, 3, 0); G.add(l);
    }
    // trem HEAD
    const target = headId ? this.posOf(r.commits[headId]) : V(0, 0, lane * DZ);
    const tpos = target.clone().add(V(0, 2.1, 0));
    if (!this.train.visible) { this.train.position.copy(tpos); this.train.visible = true; }
    this.trainFrom = this.train.position.clone(); this.trainTo = tpos; this.trainK = 0;
    this.trainLbl.element.innerHTML = '🚆 HEAD → ' + esc(r.head);
    if (ev && (ev.type === 'commit' || ev.type === 'init' || ev.type === 'conflict')) this.reframe();
  }
  ghost(p, color, html, cls) {
    const g = new THREE.Group(); g.position.copy(p);
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false });
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 1, 32), m), 0, 0, 0));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.12, 8, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 }));
    ring.rotation.x = Math.PI / 2; g.add(ring);
    const l = this.app.label(html, 'lbl ghost ' + cls); l.position.set(0, 3.8, 0); g.add(l);
    this.graph.add(g); this.pulse.push(m);
    return g;
  }
  sparks(p) {
    const n = 40, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffb347, size: 0.5, transparent: true }));
    pts.position.copy(p); pts.userData.sp = Array.from({ length: n }, () => ({ v: V((Math.random() - 0.5) * 6, Math.random() * 7, (Math.random() - 0.5) * 6), t: Math.random() }));
    this.graph.add(pts); this.spark = pts;
  }
  makeTrain() {
    const g = new THREE.Group();
    const body = mat(0xe6edf3, { rough: 0.3, metal: 0.3 });
    g.add(at(box(4.2, 1.8, 2.2, body), 0, 0.3, 0));
    g.add(at(box(1.2, 1.2, 2.0, mat(0xf85149, { rough: 0.4 })), 2.4, 0.1, 0));
    for (const x of [-1.2, 0, 1.2]) g.add(at(box(0.8, 0.6, 2.25, mat(0x1f6feb, { emissive: 0x1f6feb, ei: 0.6 })), x, 0.6, 0));
    for (const x of [-1.4, 1.4]) for (const z of [-1, 1]) { const w = cyl(0.4, 0.3, mat(0x222222), 16); w.rotation.x = Math.PI / 2; w.position.set(x, -0.7, z * 0.95); g.add(w); }
    return g;
  }
  celebrate() {
    for (let i = 0; i < 3; i++) setTimeout(() => { const st = this.stations[this.stations.length - 1]; if (st) this.sparks(st.position.clone()); }, i * 400);
  }

  tick(dt, t) {
    if (this.trainTo) { this.trainK = Math.min(1, this.trainK + dt / 0.9); this.train.position.lerpVectors(this.trainFrom, this.trainTo, easeInOut(this.trainK)); this.train.position.y += Math.sin(t * 6) * 0.05; }
    this.pulse.forEach(m => m.opacity = 0.25 + 0.25 * Math.sin(t * 4));
    if (this.spark) {
      const a = this.spark.geometry.attributes.position; const sp = this.spark.userData.sp;
      sp.forEach((s, i) => { s.t = (s.t + dt * 0.8) % 1; a.setXYZ(i, s.v.x * s.t, s.v.y * s.t - 4 * s.t * s.t + 1, s.v.z * s.t); });
      a.needsUpdate = true;
    }
  }
  reframe(dur = 0.9) {
    const r = this.git.repo;
    const n = r ? Math.max(r.order.length, 1) : 1;
    const lanes = r ? Object.values(r.lanes) : [0];
    const zc = (Math.min(...lanes, 0) + Math.max(...lanes, 0)) / 2 * DZ;
    const xc = (n - 1) * DX / 2 + (r && (r.merge || this.git.isDirty()) ? DX / 2 : 0);
    const span = Math.max(n * DX, 40);
    this.app.flyTo(V(xc, 2, zc), V(xc - span * 0.05, span * 0.42 + 14, zc + span * 0.85 + 26), dur);
  }

  pickables() { return this.stations || []; }
  hoverText(o) { const id = o.userData.commit; if (!id) return null; const c = this.git.repo.commits[id]; return id + ' – ' + c.msg + ' (clique para detalhes)'; }
  onPick(o) {
    const id = o.userData.commit; if (!id) return;
    const r = this.git.repo, c = r.commits[id];
    const files = Object.entries(c.tree).map(([f, v]) => '<b>' + esc(f) + '</b>: <code>' + esc(v.trim()) + '</code>').join('<br>');
    const p0 = c.parents[0] ? r.commits[c.parents[0]].tree['prazo.txt'] : null;
    const diff = c.parents[0] ? ('<pre class="diffbox">' + (p0 !== c.tree['prazo.txt'] ? '<span class="del">- ' + esc((p0 || '').trim()) + '</span>\n<span class="add">+ ' + esc((c.tree['prazo.txt'] || '').trim()) + '</span>' : '(sem mudança em prazo.txt)') + '</pre>') : '<p class="muted">Primeiro commit do repositório.</p>';
    this.app.modal('<h2>🚉 Commit ' + id + '</h2><p><b>Mensagem:</b> ' + esc(c.msg) + '</p><p><b>Criado no ramo:</b> ' + esc(c.branch) + ' • <b>Autor:</b> ' + esc(c.author) + '</p>' +
      '<p><b>Pai(s):</b> ' + (c.parents.length ? c.parents.join(', ') + (c.parents.length > 1 ? ' <span class="tag">commit de mesclagem</span>' : '') : '—') + '</p>' +
      '<h4>Arquivos nesta versão</h4><p>' + files + '</p><h4>Mudança em relação ao primeiro pai</h4>' + diff +
      '<p class="muted">Cada commit guarda uma foto completa dos arquivos. Por isso o histórico permite recuperar a origem de qualquer mudança.</p><div class="btns"><button class="pri" data-close>Fechar</button></div>');
  }

  /* ---------------- painel ---------------- */
  render() {
    const E = this.D.etapas, g = this.git, ch = g.changes(), r = g.repo;
    const areas = (() => {
      const wd = g.files, idx = r ? r.index : {}, head = r && g.headId() ? g.tree(g.headId()) : {};
      const cell = (obj, f) => f in obj ? '<code class="' + (hasMarkers(obj[f]) ? 'mk' : '') + '">' + esc(obj[f].trim().split('\n').join(' ⏎ ')) + '</code>' : '<span class="muted">—</span>';
      const fs = [...new Set([...Object.keys(wd), ...Object.keys(idx), ...Object.keys(head)])];
      if (!fs.length) return '<p class="muted small">Nenhum arquivo ainda.</p>';
      return '<table class="areas"><tr><th>Arquivo</th><th>📁 Pasta de trabalho</th><th>📦 Preparação (index)</th><th>🗄️ Último commit</th></tr>' +
        fs.map(f => '<tr><td>' + esc(f) + '</td><td>' + cell(wd, f) + '</td><td>' + cell(idx, f) + '</td><td>' + cell(head, f) + '</td></tr>').join('') + '</table>';
    })();
    let list = '';
    if (this.modo === 'roteiro') {
      let grp = '';
      E.forEach((e, i) => {
        if (e.grupo !== grp) { grp = e.grupo; list += '<h4>' + esc(grp) + '</h4>'; }
        const st = this.done.has(i) ? 'ok' : i === this.step ? 'now' : '';
        list += '<div class="et ' + st + '"><div class="etl"><span class="n">' + (this.done.has(i) ? '✓' : i + 1) + '</span><code>' + esc(e.cmd) + '</code>' +
          (i === this.step ? '<button class="mini" data-act="colar" data-i="' + i + '" title="Colar no terminal">📋</button>' : '') + '</div>' +
          (i === this.step && e.txt ? '<small>' + esc(e.txt) + '</small>' : '') + '</div>';
      });
    }
    const v = this.D.versoes;
    const fim = this.finished ? '<div class="done">🏁 Roteiro concluído!<br><small>Entrega: arquivo reconciliado (<code>' + esc((g.files['prazo.txt'] || '').trim()) + '</code>) e evidência do histórico.</small></div>' +
      '<div class="btns"><button data-act="txt">📄 Baixar evidência (.txt)</button><button data-act="png">🖼️ Baixar imagem do metrô</button></div><details open><summary>Exercício de fixação</summary><p>' + esc(this.D.fixacao) + '</p></details>' : '';
    this.app.panel('<h2>🚇 Aula 13 – Metrô do Git</h2>' +
      '<div class="seg"><button data-act="modo" data-m="roteiro" class="' + (this.modo === 'roteiro' ? 'on' : '') + '">📋 Roteiro da aula</button><button data-act="modo" data-m="livre" class="' + (this.modo === 'livre' ? 'on' : '') + '">🧪 Modo livre</button></div>' +
      '<details class="intro"' + (this.step === 0 && this.modo === 'roteiro' ? ' open' : '') + '><summary>1. Antes do terminal: compare as versões</summary><table class="areas"><tr><td>Original</td><td><code>' + esc(v.original) + '</code></td></tr><tr><td>Versão A</td><td><code>' + esc(v.a) + '</code></td></tr><tr><td>Versão B</td><td><code>' + esc(v.b) + '</code></td></tr></table><p class="small">O que se perderia se uma versão sobrescrevesse a outra? A decisão aprovada combina as duas: <b>' + esc(v.decisao) + '</b></p></details>' +
      fim + (this.modo === 'roteiro' ? '<div class="prog"><span style="width:' + (this.done.size / E.length * 100) + '%"></span></div><small class="muted">' + this.done.size + ' de ' + E.length + ' etapas • Tab no terminal preenche o comando da etapa atual</small>' + list
        : '<p class="muted">Experimente à vontade: crie ramos, faça commits, provoque conflitos e veja o metrô crescer. Use <code>help</code> para ver os comandos.</p>') +
      '<h4>Três áreas do Git</h4>' + areas +
      (ch ? '<p class="small muted">Ramo atual: <b>' + esc(r.head) + '</b>' + (r.merge ? ' • <span class="err">mesclagem em andamento</span>' : '') + '</p>' : '') +
      '<div class="btns"><button data-act="reset">↺ Reiniciar laboratório</button></div>');
    const done = document.querySelector('.et.now'); if (done) done.scrollIntoView({ block: 'nearest' });
  }
  act(a, b) {
    if (a === 'colar') this.paste(this.D.etapas[+b.dataset.i].cmd);
    if (a === 'modo') { this.modo = b.dataset.m; this.render(); }
    if (a === 'reset') { this.reset(); this.reframe(); }
    if (a === 'txt') {
      const txt = 'INF7 – Aula 13 – Evidência do laboratório de Git (simulador)\nData: ' + new Date().toLocaleString('pt-BR') + '\nAluno(a): ____________________  Turma: ______\n\n' + this.transcript.join('\n') + '\n\n--- Histórico final ---\n' + (this.git.repo ? this.git.graphLog(true, true) : '');
      const u = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' }));
      const l = document.createElement('a'); l.href = u; l.download = 'evidencia_git_aula13.txt'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000);
    }
    if (a === 'png') {
      this.app.renderer.render(this.app.scene, this.app.camera);
      const l = document.createElement('a'); l.href = this.app.renderer.domElement.toDataURL('image/png'); l.download = 'metro_do_git_aula13.png'; l.click();
    }
  }
}
