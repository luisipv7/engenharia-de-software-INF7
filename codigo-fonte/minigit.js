/* Mini-Git: simulador didático de um repositório Git + comandos de PowerShell (subconjunto). */

const clone = (o) => JSON.parse(JSON.stringify(o));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hasMarkers = (s) => /^(<<<<<<<|=======|>>>>>>>)/m.test(s || '');

function tokenize(line) {
  const out = []; let cur = ''; let q = null; let had = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === q) { q = null; } else cur += c; continue; }
    if (c === '"' || c === "'") { q = c; had = true; continue; }
    if (/\s/.test(c)) { if (cur || had) { out.push(cur); cur = ''; had = false; } continue; }
    cur += c;
  }
  if (cur || had) out.push(cur);
  return out;
}

function lineDiff(a, b) {
  const A = (a ?? '').split('\n'), B = (b ?? '').split('\n');
  if (A[A.length - 1] === '') A.pop(); if (B[B.length - 1] === '') B.pop();
  const n = A.length, m = B.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) { if (A[i] === B[j]) { out.push(' ' + A[i]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push('-' + A[i++]); else out.push('+' + B[j++]); }
  while (i < n) out.push('-' + A[i++]); while (j < m) out.push('+' + B[j++]);
  return out;
}

export class MiniGit {
  constructor() { this.reset(); }
  reset() {
    this.dirs = { '~': { files: {}, repo: null } };
    this.cwd = '~';
    this.seq = 0;
    this.listeners = [];
    this.lastCmd = null;
  }
  on(fn) { this.listeners.push(fn); }
  emit(ev) { this.listeners.forEach(f => f(ev, this)); }
  get dir() { return this.dirs[this.cwd]; }
  get repo() { return this.dir.repo; }
  get files() { return this.dir.files; }

  hash(msg) {
    let h = 2166136261 ^ (++this.seq * 7919);
    for (const c of msg + this.seq) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return ((h >>> 0).toString(16) + 'a1b2c3d').slice(0, 7);
  }
  headId() { const r = this.repo; return r && r.branches[r.head] || null; }
  tree(id) { return id ? this.repo.commits[id].tree : {}; }
  ancestors(id) {
    const seen = new Set(); const st = [id];
    while (st.length) { const c = st.pop(); if (!c || seen.has(c)) continue; seen.add(c); st.push(...this.repo.commits[c].parents); }
    return seen;
  }
  mergeBase(a, b) {
    const A = this.ancestors(a); const order = [b]; const seen = new Set();
    while (order.length) { const c = order.shift(); if (seen.has(c)) continue; seen.add(c); if (A.has(c)) return c; order.push(...this.repo.commits[c].parents); }
    return null;
  }
  changes() {
    const r = this.repo; if (!r) return null;
    const head = this.tree(this.headId()), idx = r.index, wd = this.files;
    const staged = [], unstaged = [], untracked = [];
    for (const f of new Set([...Object.keys(head), ...Object.keys(idx)])) {
      if (!(f in head)) staged.push(['novo arquivo', f]);
      else if (!(f in idx)) staged.push(['excluído', f]);
      else if (head[f] !== idx[f]) staged.push(['modificado', f]);
    }
    for (const f of new Set([...Object.keys(idx), ...Object.keys(wd)])) {
      if (!(f in idx)) { if (f in wd) untracked.push(f); continue; }
      if (!(f in wd)) unstaged.push(['excluído', f]);
      else if (idx[f] !== wd[f]) unstaged.push(['modificado', f]);
    }
    return { staged, unstaged, untracked, conflicts: r.merge ? r.merge.conflicts.slice() : [] };
  }
  isDirty() { const c = this.changes(); return c && (c.staged.length || c.unstaged.length || c.conflicts.length); }

  /* ------------- executor ------------- */
  run(line) {
    line = line.trim();
    if (!line) return { out: '' };
    this.lastCmd = line;
    let res;
    try { res = this.exec(tokenize(line), line); }
    catch (e) { res = { out: e.message, err: true }; }
    res = res || { out: '' };
    this.emit({ type: 'cmd', line, res });
    return res;
  }
  fail(msg) { throw new Error(msg); }
  needRepo() { if (!this.repo) this.fail('fatal: não é um repositório git (nem nenhuma das pastas acima): .git\n💡 Dica: use "git init" dentro da pasta do laboratório.'); }

  exec(t, line) {
    const cmd = (t[0] || '').toLowerCase();
    // ---------- PowerShell / shell ----------
    if (cmd === 'new-item' || cmd === 'mkdir' || cmd === 'md') {
      const name = t.filter((x, i) => i > 0 && !x.startsWith('-') && !/^directory$/i.test(x) && t[i - 1]?.toLowerCase() !== '-itemtype').pop()
        || t[t.length - 1];
      if (!name || name.startsWith('-')) this.fail('Informe o nome da pasta.');
      if (this.cwd !== '~') this.fail('Neste simulador, crie as pastas a partir da pasta inicial (~).');
      if (this.dirs[name]) this.fail("New-Item: já existe um item com o nome '" + name + "'.");
      this.dirs[name] = { files: {}, repo: null };
      this.emit({ type: 'fs' });
      return { out: '\n    Diretório: ~\n\nMode          Name\n----          ----\nd-----        ' + name + '\n' };
    }
    if (cmd === 'set-location' || cmd === 'cd' || cmd === 'sl' || cmd === 'chdir') {
      const name = t[1];
      if (!name || name === '~') { this.cwd = '~'; this.emit({ type: 'fs' }); return { out: '' }; }
      if (name === '..') { this.cwd = '~'; this.emit({ type: 'fs' }); return { out: '' }; }
      const n = name.replace(/^\.\\|^\.\//, '').replace(/[\\/]$/, '');
      if (!this.dirs[n] || n === '~') this.fail("Set-Location: não é possível localizar o caminho '" + name + "' porque ele não existe.");
      this.cwd = n; this.emit({ type: 'fs' }); return { out: '' };
    }
    if (cmd === 'pwd' || cmd === 'get-location') return { out: '\nPath\n----\nC:\\Laboratorio\\' + (this.cwd === '~' ? '' : this.cwd) + '\n' };
    if (cmd === 'ls' || cmd === 'dir' || cmd === 'get-childitem' || cmd === 'gci') {
      const ds = this.cwd === '~' ? Object.keys(this.dirs).filter(d => d !== '~') : [];
      const fs = Object.keys(this.files);
      if (!ds.length && !fs.length) return { out: '(pasta vazia)' };
      return { out: ds.map(d => 'd-----  ' + d).concat(fs.map(f => '-a----  ' + f)).join('\n') };
    }
    if (cmd === 'set-content' || cmd === 'out-file' || cmd === 'add-content' || cmd === 'sc' || cmd === 'ac') {
      const args = []; for (let i = 1; i < t.length; i++) { const a = t[i]; if (/^-encoding$/i.test(a)) { i++; continue; } if (/^-(path|value|nonewline|force)$/i.test(a)) continue; args.push(a); }
      const [file, ...rest] = args;
      if (!file || !rest.length) this.fail("Uso: Set-Content prazo.txt 'texto do arquivo'");
      const text = rest.join(' ');
      if (cmd.startsWith('add') || cmd === 'ac') this.files[file] = (this.files[file] || '') + text + '\n';
      else this.files[file] = text + '\n';
      this.emit({ type: 'fs' }); return { out: '' };
    }
    if (cmd === 'echo' && line.includes('>')) {
      const m = line.match(/^echo\s+(["']?)(.*?)\1\s*(>>?)\s*(\S+)\s*$/i);
      if (!m) this.fail('Uso: echo "texto" > arquivo.txt');
      this.files[m[4]] = (m[3] === '>>' ? (this.files[m[4]] || '') : '') + m[2] + '\n';
      this.emit({ type: 'fs' }); return { out: '' };
    }
    if (cmd === 'get-content' || cmd === 'cat' || cmd === 'type' || cmd === 'gc') {
      const f = t[1]; if (!(f in this.files)) this.fail("Get-Content: não é possível localizar o caminho '" + f + "' porque ele não existe.");
      return { out: this.files[f].replace(/\n$/, '') };
    }
    if (['notepad', 'code', 'nano', 'notepad.exe', 'vim', 'edit'].includes(cmd)) {
      const f = t[1]; if (!f) this.fail('Informe o arquivo: notepad prazo.txt');
      if (!(f in this.files)) this.files[f] = '';
      return { out: '(abrindo ' + f + ' no editor…)', edit: f };
    }
    if (cmd === 'clear' || cmd === 'cls') return { clear: true, out: '' };
    if (cmd === 'git') return this.git(t.slice(1));
    this.fail("'" + t[0] + "' não é reconhecido neste simulador. Digite help para ver os comandos disponíveis.");
  }

  saveFile(f, content) { this.files[f] = content.endsWith('\n') ? content : content + '\n'; this.emit({ type: 'fs', edited: f }); }

  /* ------------- git ------------- */
  git(a) {
    const sub = a[0];
    if (!sub || sub === 'help' || sub === '--help') return { out: 'Comandos simulados: init, status, add, commit, switch, checkout, branch, merge, diff, log, config.' };
    if (sub === 'config') return { out: '' };
    if (sub === 'version' || sub === '--version') return { out: 'git version 2.x (simulador INF7)' };
    if (sub === 'init') {
      let b = 'master'; const i = a.indexOf('-b'); if (i >= 0 && a[i + 1]) b = a[i + 1];
      const ib = a.findIndex(x => x.startsWith('--initial-branch=')); if (ib >= 0) b = a[ib].split('=')[1];
      if (this.cwd === '~') this.fail('⚠️ Crie e entre na pasta do laboratório antes (New-Item e Set-Location).');
      const re = !!this.repo;
      this.dir.repo = { head: b, branches: {}, commits: {}, order: [], index: {}, merge: null, lanes: { [b]: 0 }, nextLane: 1 };
      this.emit({ type: 'init' });
      return { out: (re ? 'Reinicializado' : 'Inicializado') + ' repositório Git vazio em C:/Laboratorio/' + this.cwd + '/.git/' };
    }
    this.needRepo();
    const r = this.repo;
    switch (sub) {
      case 'status': return { out: this.status() };
      case 'add': {
        const paths = a.slice(1).filter(x => !x.startsWith('-') || x === '-A');
        if (!paths.length) this.fail('Nada especificado, nada adicionado.\n💡 Dica: git add prazo.txt');
        const all = paths.includes('.') || paths.includes('-A') || paths.includes('--all');
        const list = all ? [...new Set([...Object.keys(this.files), ...Object.keys(r.index)])] : paths;
        for (const f of list) {
          if (f in this.files) r.index[f] = this.files[f];
          else if (f in r.index) delete r.index[f];
          else this.fail("fatal: o pathspec '" + f + "' não corresponde a nenhum arquivo");
          if (r.merge) r.merge.conflicts = r.merge.conflicts.filter(x => x !== f);
        }
        this.emit({ type: 'add' }); return { out: '' };
      }
      case 'commit': {
        const mi = a.findIndex(x => x === '-m' || x === '--message');
        if (mi < 0 || a[mi + 1] == null) this.fail('💡 Neste simulador, informe a mensagem: git commit -m "mensagem"');
        const msg = a[mi + 1];
        if (a.includes('-a') || a.includes('-am')) for (const f of Object.keys(r.index)) if (f in this.files) r.index[f] = this.files[f];
        if (r.merge && r.merge.conflicts.length) this.fail('error: Não é possível fazer commit porque você tem arquivos não mesclados.\ndica: Corrija-os na árvore de trabalho e então use \'git add <arquivo>\'\nfatal: Saindo por causa de conflito não resolvido.');
        const ch = this.changes();
        if (!ch.staged.length && !r.merge) this.fail('No ramo ' + r.head + '\nnada a submeter' + (ch.unstaged.length || ch.untracked.length ? ' (use "git add" para preparar as alterações)' : ', árvore de trabalho limpa'));
        const marked = Object.entries(r.index).filter(([, v]) => hasMarkers(v)).map(([f]) => f);
        if (marked.length) this.fail('⚠️ O arquivo ' + marked.join(', ') + ' ainda tem marcadores de conflito (<<<<<<< ======= >>>>>>>).\nNo Git de verdade o commit seria aceito e o arquivo ficaria quebrado; aqui o simulador bloqueia para você revisar.\nAbra com: notepad ' + marked[0]);
        const parent = this.headId();
        const id = this.hash(msg);
        const parents = parent ? [parent] : [];
        if (r.merge) parents.push(r.merge.theirs);
        const lane = r.lanes[r.head] ?? 0;
        r.commits[id] = { id, msg, parents, tree: clone(r.index), branch: r.head, lane, n: r.order.length, merge: !!r.merge, author: 'Aluno INF7' };
        r.order.push(id);
        r.branches[r.head] = id;
        const diffStat = this.stat(parent ? this.tree(parent) : {}, r.index);
        const wasMerge = !!r.merge; r.merge = null;
        this.emit({ type: 'commit', id, merge: wasMerge });
        return { out: '[' + r.head + (parent ? '' : ' (root-commit)') + ' ' + id + '] ' + msg + '\n ' + diffStat };
      }
      case 'branch': {
        const names = a.slice(1).filter(x => !x.startsWith('-'));
        if (!names.length) {
          const bs = Object.keys(r.branches);
          if (!bs.length) return { out: '' };
          return { out: bs.map(b => (b === r.head ? '* ' : '  ') + b).join('\n') };
        }
        if (a.includes('-d') || a.includes('-D')) { const b = names[0]; if (b === r.head) this.fail("error: não é possível excluir o ramo '" + b + "' em uso"); delete r.branches[b]; this.emit({ type: 'branch' }); return { out: "Ramo " + b + " excluído." }; }
        this.createBranch(names[0]); this.emit({ type: 'branch' }); return { out: '' };
      }
      case 'switch': case 'checkout': {
        const create = a.includes('-c') || a.includes('-b') || a.includes('-C') || a.includes('-B');
        const name = a.slice(1).filter(x => !x.startsWith('-')).pop();
        if (!name) this.fail('fatal: falta o nome do ramo');
        if (create) {
          this.createBranch(name); r.head = name; this.emit({ type: 'switch' });
          return { out: "Alternado para o novo ramo '" + name + "'" };
        }
        if (!(name in r.branches)) {
          if (Object.keys(r.branches).length === 0 && name === r.head) return { out: "Já está em '" + name + "'" };
          this.fail("fatal: referência inválida: " + name + (sub === 'switch' ? '\n💡 Para criar um ramo novo: git switch -c ' + name : ''));
        }
        if (name === r.head) return { out: "Já está em '" + name + "'" };
        if (r.merge) this.fail('error: você precisa resolver a mesclagem atual primeiro');
        const ch = this.changes();
        if (ch.staged.length || ch.unstaged.length) this.fail('error: Suas alterações locais nos seguintes arquivos seriam sobrescritas:\n\t' + [...ch.staged, ...ch.unstaged].map(x => x[1]).join('\n\t') + '\nFaça commit das alterações antes de trocar de ramo.');
        r.head = name;
        const tr = this.tree(r.branches[name]);
        r.index = clone(tr);
        for (const f of Object.keys(this.files)) if (!(f in tr) && !ch.untracked.includes(f)) delete this.files[f];
        Object.assign(this.files, clone(tr));
        this.emit({ type: 'switch' });
        return { out: "Alternado para o ramo '" + name + "'" };
      }
      case 'merge': {
        if (a.includes('--abort')) {
          if (!r.merge) this.fail('fatal: não há mesclagem para abortar (MERGE_HEAD ausente).');
          const tr = this.tree(this.headId()); r.index = clone(tr); Object.assign(this.files, clone(tr)); r.merge = null;
          this.emit({ type: 'abort' }); return { out: 'Mesclagem abortada.' };
        }
        const name = a.slice(1).filter(x => !x.startsWith('-')).pop();
        if (!name) this.fail('fatal: informe o ramo a mesclar');
        if (!(name in r.branches)) this.fail('merge: ' + name + ' - não é algo que possamos mesclar');
        if (r.merge) this.fail('error: A mesclagem não foi concluída (MERGE_HEAD existe).\ndica: Faça commit das suas alterações antes de mesclar de novo.');
        if (this.isDirty()) this.fail('error: Suas alterações locais seriam sobrescritas pela mesclagem. Faça commit antes.');
        const ours = this.headId(), theirs = r.branches[name];
        if (!ours) this.fail('fatal: o ramo atual não tem commits');
        if (this.ancestors(ours).has(theirs)) return { out: 'Já está atualizado.' };
        if (this.ancestors(theirs).has(ours)) {
          const st = this.stat(this.tree(ours), this.tree(theirs));
          r.branches[r.head] = theirs; r.index = clone(this.tree(theirs)); Object.assign(this.files, clone(this.tree(theirs)));
          this.emit({ type: 'ff', from: ours, to: theirs });
          return { out: 'Atualizando ' + ours + '..' + theirs + '\nFast-forward\n ' + st };
        }
        const base = this.mergeBase(ours, theirs), B = this.tree(base), O = this.tree(ours), T = this.tree(theirs);
        const res = {}, conflicts = [], auto = [];
        for (const f of new Set([...Object.keys(O), ...Object.keys(T)])) {
          const b = B[f], o = O[f], tt = T[f];
          if (o === tt) { if (o != null) res[f] = o; }
          else if (o === b) { if (tt != null) res[f] = tt; auto.push(f); }
          else if (tt === b) { if (o != null) res[f] = o; }
          else { conflicts.push(f); auto.push(f); res[f] = '<<<<<<< HEAD\n' + (o || '') + '=======\n' + (tt || '') + '>>>>>>> ' + name + '\n'; }
        }
        r.merge = { theirs, branch: name, conflicts: conflicts.slice(), base };
        for (const f of Object.keys(res)) { this.files[f] = res[f]; if (!conflicts.includes(f)) r.index[f] = res[f]; }
        if (conflicts.length) {
          this.emit({ type: 'conflict', files: conflicts, ours, theirs });
          return { out: auto.map(f => 'Mesclagem automática de ' + f).join('\n') + '\n' + conflicts.map(f => 'CONFLITO (conteúdo): Conflito de mesclagem em ' + f).join('\n') + '\nA mesclagem automática falhou; corrija os conflitos e então faça commit do resultado.', warn: true };
        }
        const msg = "Merge branch '" + name + "'";
        return this.git(['commit', '-m', msg]);
      }
      case 'diff': {
        const cached = a.includes('--cached') || a.includes('--staged');
        let from, to;
        if (cached) { from = this.tree(this.headId()); to = r.index; }
        else { from = clone(r.index); to = this.files; if (r.merge) for (const f of r.merge.conflicts) from[f] = this.tree(this.headId())[f]; }
        const out = [];
        for (const f of new Set([...Object.keys(from), ...Object.keys(to)])) {
          if (!cached && !(f in from) && f in to) continue;
          if (from[f] === to[f]) continue;
          const d = lineDiff(from[f], to[f]);
          out.push('diff --git a/' + f + ' b/' + f + '\n--- ' + (f in from ? 'a/' + f : '/dev/null') + '\n+++ ' + (f in to ? 'b/' + f : '/dev/null') + '\n@@ -1 +1 @@\n' + d.join('\n'));
        }
        this.emit({ type: 'diff', cached });
        return { out: out.join('\n'), diff: true };
      }
      case 'log': {
        const one = a.includes('--oneline'), graph = a.includes('--graph'), all = a.includes('--all');
        if (!this.headId() && !all) this.fail("fatal: seu ramo atual '" + r.head + "' ainda não tem nenhum commit");
        this.emit({ type: 'log', graph });
        return { out: graph ? this.graphLog(all, one) : this.plainLog(all, one), log: true };
      }
      case 'restore': {
        const staged = a.includes('--staged'); const fs = a.slice(1).filter(x => !x.startsWith('-'));
        for (const f of fs) { if (staged) { const h = this.tree(this.headId()); if (f in h) r.index[f] = h[f]; else delete r.index[f]; } else if (f in r.index) this.files[f] = r.index[f]; }
        this.emit({ type: 'fs' }); return { out: '' };
      }
      default: this.fail("git: '" + sub + "' não é um comando simulado. Use: init, status, add, commit, switch, branch, merge, diff, log.");
    }
  }

  createBranch(name) {
    const r = this.repo;
    if (!this.headId()) this.fail("fatal: não é um nome de objeto válido: '" + r.head + "'.\n💡 Faça o primeiro commit antes de criar ramos.");
    if (name in r.branches) this.fail("fatal: já existe um ramo chamado '" + name + "'.");
    r.branches[name] = this.headId();
    if (!(name in r.lanes)) { const k = r.nextLane++; r.lanes[name] = (k % 2 ? 1 : -1) * Math.ceil(k / 2); }
  }
  stat(a, b) {
    const fs = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(f => a[f] !== b[f]);
    let ins = 0, del = 0;
    fs.forEach(f => lineDiff(a[f], b[f]).forEach(l => { if (l[0] === '+') ins++; if (l[0] === '-') del++; }));
    return fs.length + ' arquivo' + (fs.length === 1 ? '' : 's') + ' alterado' + (fs.length === 1 ? '' : 's') + (ins ? ', ' + ins + ' inserç' + (ins === 1 ? 'ão' : 'ões') + '(+)' : '') + (del ? ', ' + del + ' exclus' + (del === 1 ? 'ão' : 'ões') + '(-)' : '');
  }
  status() {
    const r = this.repo, c = this.changes(), out = ['No ramo ' + r.head];
    if (!this.headId()) out.push('', 'Ainda não há commits');
    if (r.merge) {
      out.push('Você tem caminhos não mesclados.', '  (corrija os conflitos e execute "git commit")', '  (use "git merge --abort" para abortar a mesclagem)');
    }
    const stagedNC = c.staged.filter(x => !c.conflicts.includes(x[1]));
    if (stagedNC.length) out.push('', 'Mudanças a serem submetidas:', '  (use "git restore --staged <arquivo>..." para despreparar)', ...stagedNC.map(([k, f]) => '\t' + k + ':   ' + f));
    if (c.conflicts.length) out.push('', 'Caminhos não mesclados:', '  (use "git add <arquivo>..." para marcar a resolução)', ...c.conflicts.map(f => '\tambos modificados:   ' + f));
    const un = c.unstaged.filter(x => !c.conflicts.includes(x[1]));
    if (un.length) out.push('', 'Mudanças não preparadas para submissão:', '  (use "git add <arquivo>..." para atualizar o que será submetido)', ...un.map(([k, f]) => '\t' + k + ':   ' + f));
    if (c.untracked.length) out.push('', 'Arquivos não monitorados:', '  (use "git add <arquivo>..." para incluir no que será submetido)', ...c.untracked.map(f => '\t' + f));
    if (!stagedNC.length && !un.length && !c.untracked.length && !c.conflicts.length && !r.merge) out.push(this.headId() ? 'nada a submeter, árvore de trabalho limpa' : '', !this.headId() ? 'nada a submeter (crie/copie arquivos e use "git add" para monitorar)' : '');
    else if (r.merge && !c.conflicts.length) out.push('', 'Todos os conflitos foram corrigidos, mas você ainda está mesclando.', '  (use "git commit" para concluir a mesclagem)');
    return out.filter((l, i, arr) => !(l === '' && arr[i - 1] === '')).join('\n');
  }
  decor(id) {
    const r = this.repo, names = Object.entries(r.branches).filter(([, v]) => v === id).map(([k]) => k);
    if (!names.length) return '';
    const parts = names.map(n => n === r.head ? 'HEAD -> ' + n : n);
    parts.sort((x, y) => (y.startsWith('HEAD') ? 1 : 0) - (x.startsWith('HEAD') ? 1 : 0));
    return ' (' + parts.join(', ') + ')';
  }
  listCommits(all) {
    const r = this.repo;
    const starts = all ? Object.values(r.branches) : [this.headId()];
    const set = new Set(); starts.forEach(s => s && this.ancestors(s).forEach(x => set.add(x)));
    return [...set].sort((a, b) => r.commits[b].n - r.commits[a].n);
  }
  plainLog(all, one) {
    const r = this.repo;
    return this.listCommits(all).map(id => {
      const c = r.commits[id];
      if (one) return id + this.decor(id) + ' ' + c.msg;
      return 'commit ' + id + 'f00d' + this.decor(id) + (c.parents.length > 1 ? '\nMerge: ' + c.parents.join(' ') : '') + '\nAuthor: ' + c.author + ' <aluno@escola.exemplo>\n\n    ' + c.msg + '\n';
    }).join('\n');
  }
  graphLog(all, one) {
    const r = this.repo, ids = this.listCommits(all), lines = [];
    let cols = [];
    for (const id of ids) {
      const c = r.commits[id];
      let col = cols.indexOf(id);
      if (col < 0) { cols.push(id); col = cols.length - 1; }
      const row = cols.map((x, i) => (i === col ? '*' : '|')).join(' ');
      lines.push(row + (c.parents.length > 1 ? '   ' : ' ') + id + this.decor(id) + ' ' + c.msg);
      const ps = c.parents;
      if (!ps.length) cols.splice(col, 1);
      else {
        cols[col] = ps[0];
        const extra = ps.slice(1).filter(p => !cols.includes(p));
        if (extra.length) {
          cols.splice(col + 1, 0, ...extra);
          lines.push(cols.map((x, i) => (i === col + 1 ? '\\' : '|')).join(' ').replace(/ \\/g, '\\'));
        }
      }
      for (let i = 0; i < cols.length; i++) {
        const j = cols.indexOf(cols[i], i + 1);
        if (j > i) {
          lines.push(cols.map((x, k) => (k === j ? '/' : '|')).join(' ').replace(/ \//g, '/'));
          cols.splice(j, 1); i--;
        }
      }
    }
    return lines.join('\n');
  }
}

export { hasMarkers, lineDiff, tokenize };
