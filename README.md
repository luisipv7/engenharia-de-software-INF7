# INF7 Lab 3D – Engenharia de Software

Atividades em 3D para a disciplina **INF7 – Engenharia de Software** (Técnico em Informática, ETE Mascarenhas). Roda no navegador, sem instalar nada. Feito com a biblioteca [three.js](https://threejs.org/) (licença MIT); todos os modelos são gerados pelo próprio código.

## Atividades

**Aula 13 – Metrô do Git** (`index.html?aula=13`)
Terminal simulado (PowerShell + Git) com o mesmo roteiro de `Aula_13/Roteiro_Git.md`. Cada commit vira uma estação, cada ramo é uma linha do metrô e o HEAD é o trem. O segundo merge provoca o conflito em `prazo.txt` (com os marcadores `<<<<<<<`, `=======` e `>>>>>>>`). O aluno resolve no editor (`notepad prazo.txt`), faz `git add`, `git commit` e vê as linhas se reencontrarem. O painel mostra as três áreas do Git (pasta de trabalho, preparação e último commit) e, no fim, gera a evidência em `.txt` e uma imagem do metrô. Funciona mesmo sem o Git instalado. Há também um **modo livre**.
Comandos simulados: `New-Item`, `Set-Location`/`cd`, `ls`, `Set-Content`, `Get-Content`, `notepad`, `git init`, `status`, `add`, `commit -m`, `switch [-c]`, `checkout [-b]`, `branch`, `merge`, `merge --abort`, `diff [--cached]`, `log [--oneline] [--graph] [--all]`, `restore`.

**Aula 04 – Modelos de processo** (`index.html?aula=04`)
Cascata (degraus com água e o custo de uma mudança tardia), incremental (prédio entregue andar por andar, já utilizável), iterativo (a mesma peça refinada a cada rodada de avaliação) e espiral (voltas com análise de riscos e protótipos). Inclui a matriz comparativa e o desafio dos 4 cenários da apostila, com a pista de cada um.

**Aula 11 – Máquina de teste de limites** (`index.html?aula=11`)
Os 8 casos de teste do login da apostila (CT-01 a CT-08). O aluno preenche o resultado **esperado**, roda a esteira (portões: campos obrigatórios → tamanho 8 a 20 → autenticação) e compara com o **obtido**, que reproduz os resultados simulados da planilha `Modelos_INF7.xlsx`. O CT-08 (21 caracteres) revela o defeito de valor-limite (`> 21` no lugar de `> 20`). Depois, o aluno aplica a correção e roda o teste de regressão. A matriz pode ser baixada em CSV para colar na planilha.

## Usar e publicar

- Offline: abra `index.html` com dois cliques (Chrome, Edge ou Firefox atualizados, com WebGL).
- GitHub Pages: envie todo o conteúdo desta pasta para um repositório e ative *Settings → Pages → Deploy from a branch (main, /root)*.
- Links para os slides: `index.html?aula=13`, `?aula=04`, `?aula=11`.

## Editar

Os textos, o roteiro do Git, os cenários e os casos de teste ficam em `dados.js` (não precisa recompilar). O código-fonte está em `codigo-fonte/`; para recompilar: `cd codigo-fonte && npm install && npm run build`.
