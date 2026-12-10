/* INF7 Lab 3D – textos e atividades (pode editar à vontade; não precisa recompilar). */
'use strict';

window.INF7 = {
  /* ===================== AULA 13 – VERSIONAMENTO ===================== */
  git: {
    versoes: { original: 'Prazo: 5 dias uteis.', a: 'Prazo: 5 dias corridos.', b: 'Prazo: 7 dias uteis.', decisao: 'Prazo: 7 dias corridos.' },
    etapas: [
      { grupo: 'Preparação', cmd: 'New-Item -ItemType Directory INF7-Git-Lab', re: '^(new-item|mkdir|md)\\b', txt: 'Cria a pasta do laboratório.' },
      { grupo: 'Preparação', cmd: 'Set-Location INF7-Git-Lab', re: '^(set-location|cd|sl)\\b', txt: 'Entra na pasta.' },
      { grupo: 'Preparação', cmd: 'git init -b principal', re: '^git init', txt: 'Cria o repositório com o ramo principal. Aparece a primeira estação do metrô (ainda vazia).' },
      { grupo: 'Preparação', cmd: "Set-Content -Encoding ascii prazo.txt 'Prazo: 5 dias uteis.'", re: '^(set-content|sc|echo)\\b', txt: 'Cria o arquivo na pasta de trabalho. Ele ainda não está no Git: veja o painel "Três áreas".' },
      { grupo: 'Preparação', cmd: 'git add prazo.txt', re: '^git add', txt: 'Prepara o arquivo (área de preparação, ou staging).' },
      { grupo: 'Preparação', cmd: 'git commit -m "Registra prazo inicial"', re: '^git commit', txt: 'Grava a primeira versão no histórico: nasce a primeira estação.' },
      { grupo: 'Alterações paralelas', cmd: 'git switch -c dias-corridos', re: '^git (switch|checkout)\\s+-[cb]\\s+dias-corridos', txt: 'Cria um ramo (uma nova linha do metrô) e entra nele.' },
      { grupo: 'Alterações paralelas', cmd: "Set-Content -Encoding ascii prazo.txt 'Prazo: 5 dias corridos.'", re: '^(set-content|sc|echo)\\b', txt: 'Pessoa A muda a forma de contagem.' },
      { grupo: 'Alterações paralelas', cmd: 'git add prazo.txt', re: '^git add', txt: '' },
      { grupo: 'Alterações paralelas', cmd: 'git commit -m "Adota dias corridos"', re: '^git commit', txt: 'Nova estação na linha dias-corridos.' },
      { grupo: 'Alterações paralelas', cmd: 'git switch principal', re: '^git (switch|checkout)\\s+principal', txt: 'Volta ao ramo principal: o trem (HEAD) muda de linha e o arquivo volta a "5 dias uteis".' },
      { grupo: 'Alterações paralelas', cmd: 'git switch -c prazo-sete', re: '^git (switch|checkout)\\s+-[cb]\\s+prazo-sete', txt: 'Outro ramo, criado a partir do mesmo ponto.' },
      { grupo: 'Alterações paralelas', cmd: "Set-Content -Encoding ascii prazo.txt 'Prazo: 7 dias uteis.'", re: '^(set-content|sc|echo)\\b', txt: 'Pessoa B muda o número de dias.' },
      { grupo: 'Alterações paralelas', cmd: 'git add prazo.txt', re: '^git add', txt: '' },
      { grupo: 'Alterações paralelas', cmd: 'git commit -m "Amplia prazo para sete dias"', re: '^git commit', txt: 'Agora há duas linhas paralelas saindo da mesma estação.' },
      { grupo: 'Alterações paralelas', cmd: 'git switch principal', re: '^git (switch|checkout)\\s+principal', txt: '' },
      { grupo: 'Alterações paralelas', cmd: 'git merge dias-corridos', re: '^git merge\\s+dias-corridos', txt: 'Fast-forward: o principal só "anda para a frente" até a estação de dias-corridos.' },
      { grupo: 'Alterações paralelas', cmd: 'git merge prazo-sete', re: '^git merge\\s+prazo-sete', txt: 'As duas linhas mudaram a MESMA linha do arquivo: CONFLITO!' },
      { grupo: 'Resolução', cmd: 'git status', re: '^git status', txt: 'Mostra o arquivo em conflito ("ambos modificados").' },
      { grupo: 'Resolução', cmd: 'notepad prazo.txt', re: '^(notepad|code|nano|edit)\\b', txt: 'Abra o arquivo, apague os marcadores e escreva a regra aprovada: "Prazo: 7 dias corridos."', check: 'resolvido' },
      { grupo: 'Resolução', cmd: 'git diff', re: '^git diff\\s*$', txt: 'Mostra o que mudou em relação à sua versão (HEAD).' },
      { grupo: 'Resolução', cmd: 'git add prazo.txt', re: '^git add', txt: 'Marca o conflito como resolvido.' },
      { grupo: 'Resolução', cmd: 'git diff --cached', re: '^git diff\\s+--(cached|staged)', txt: 'Confere o que vai entrar no commit.' },
      { grupo: 'Resolução', cmd: 'git commit -m "Concilia prazo e forma de contagem"', re: '^git commit', txt: 'Commit de mesclagem: as duas linhas se reencontram na mesma estação.' },
      { grupo: 'Resolução', cmd: 'git log --oneline --graph --all', re: '^git log', txt: 'O histórico mostra de onde veio cada mudança. Compare com o metrô 3D!' },
      { grupo: 'Resolução', cmd: 'git status', re: '^git status', txt: 'Árvore de trabalho limpa. Missão cumprida!' }
    ],
    fixacao: 'Alterar linhas diferentes sempre produz uma integração logicamente correta? Pense em um exemplo: uma pessoa muda o prazo para "7 dias" em uma linha e outra muda, em outra linha, a multa para "R$ 1 por dia útil de atraso".'
  },

  /* ===================== AULA 04 – MODELOS DE PROCESSO ===================== */
  modelos: [
    { id: 'cascata', nome: 'Cascata', cor: '#58a6ff', resumo: 'Fases em sequência, cada uma aprovada antes da próxima. Como água descendo degraus: voltar custa caro.',
      sequencia: 'Linear: requisitos → projeto → implementação → testes → implantação.', mudancas: 'Difíceis e caras depois que a fase foi aprovada.', riscos: 'Descobertos tarde, muitas vezes só nos testes.', entrega: 'Uma única entrega no final.',
      fases: ['Requisitos', 'Projeto', 'Implementação', 'Testes', 'Implantação'] },
    { id: 'incremental', nome: 'Incremental', cor: '#3fb950', resumo: 'O sistema é entregue em partes utilizáveis. Cada incremento soma uma funcionalidade pronta ao que já existe.',
      sequencia: 'Várias mini-sequências, uma por incremento.', mudancas: 'Entram nos próximos incrementos.', riscos: 'Reduzidos porque o usuário já usa as primeiras partes.', entrega: 'Partes utilizáveis a cada incremento.',
      incrementos: ['Incremento 1: cadastro', 'Incremento 2: consulta', 'Incremento 3: relatórios'] },
    { id: 'iterativo', nome: 'Iterativo', cor: '#e3b341', resumo: 'A mesma solução é revisada e refinada várias vezes, com avaliação do usuário a cada rodada.',
      sequencia: 'Ciclos repetidos sobre a solução inteira.', mudancas: 'Bem-vindas: cada rodada incorpora a avaliação.', riscos: 'Reduzidos por feedback frequente, sem análise formal.', entrega: 'Versões cada vez melhores da mesma solução.',
      iteracoes: ['Rodada 1: rascunho', 'Rodada 2: ajustes após avaliação', 'Rodada 3: versão refinada'] },
    { id: 'espiral', nome: 'Espiral', cor: '#f85149', resumo: 'Cada volta da espiral passa por objetivos, análise de riscos (com protótipos), desenvolvimento e planejamento.',
      sequencia: 'Voltas sucessivas, cada uma com quatro quadrantes.', mudancas: 'Avaliadas a cada volta.', riscos: 'Tratados explicitamente, com experimentos e protótipos antes de decidir.', entrega: 'Cresce a cada volta, com custo acumulado.',
      quadrantes: ['1. Objetivos e alternativas', '2. Análise de riscos e protótipo', '3. Desenvolvimento e teste', '4. Planejamento da próxima volta'] }
  ],
  cenarios: [
    { txt: 'Cadastro com escopo estável e aprovação formal ao fim de cada fase.', r: 'cascata', pista: 'Escopo estável + aprovação formal por fase = sequência controlada. Risco que permanece: descobrir um problema só nos testes.' },
    { txt: 'Portal que deve ser entregue em partes que os usuários já possam usar.', r: 'incremental', pista: '"Partes utilizáveis" é a marca do incremental: cada entrega soma uma funcionalidade pronta.' },
    { txt: 'Interface de agenda que precisa de várias rodadas de avaliação com os usuários.', r: 'iterativo', pista: '"Rodadas de avaliação" indicam revisar a mesma solução repetidas vezes.' },
    { txt: 'Integração com alto risco técnico que exige experimentos antes de decidir.', r: 'espiral', pista: '"Alto risco" e "experimentos antes de decidir" pedem análise de riscos com protótipos a cada volta.' }
  ],
  fixacao04: 'Entregar em partes (incremental) é diferente de revisar repetidamente (iterativo). No incremental, cada parte nova fica pronta; no iterativo, a solução inteira é retrabalhada a cada rodada.',

  /* ===================== AULA 11 – TESTE DE SOFTWARE ===================== */
  login: {
    regra: 'Usuário e senha são obrigatórios. A senha deve ter de 8 a 20 caracteres. Credenciais inválidas recebem a mesma mensagem genérica.',
    resultados: ['Acesso liberado', 'Credenciais inválidas', 'Preencha os campos obrigatórios', 'Tamanho inválido'],
    casos: [
      { id: 'CT-01', cenario: 'Login válido', pre: 'Usuário aluno.teste cadastrado com a senha Senha#2026.', usuario: 'aluno.teste', senha: 'Senha#2026', conta: true, correta: true },
      { id: 'CT-02', cenario: 'Senha incorreta', pre: 'Usuário aluno.teste cadastrado.', usuario: 'aluno.teste', senha: 'Errada#2026', conta: true, correta: false },
      { id: 'CT-03', cenario: 'Usuário inexistente', pre: 'Usuário fantasma.x NÃO cadastrado.', usuario: 'fantasma.x', senha: 'Senha#2026', conta: false, correta: false },
      { id: 'CT-04', cenario: 'Campos em branco', pre: 'Tela de login aberta.', usuario: '', senha: '', conta: false, correta: false },
      { id: 'CT-05', cenario: 'Senha com 7 caracteres', pre: 'Usuário aluno.teste cadastrado.', usuario: 'aluno.teste', senha: 'Abc#123', conta: true, correta: false },
      { id: 'CT-06', cenario: 'Senha com 8 caracteres', pre: 'Usuário aluno8 cadastrado com a senha Abc#1234 (fictícia).', usuario: 'aluno8', senha: 'Abc#1234', conta: true, correta: true },
      { id: 'CT-07', cenario: 'Senha com 20 caracteres', pre: 'Usuário aluno20 cadastrado com a senha de 20 caracteres (fictícia).', usuario: 'aluno20', senha: 'Abcdefghij#123456789', conta: true, correta: true },
      { id: 'CT-08', cenario: 'Senha com 21 caracteres', pre: 'Conta de teste aluno21 criada direto no banco com senha de 21 caracteres.', usuario: 'aluno21', senha: 'Abcdefghij#1234567890', conta: true, correta: true }
    ],
    codigoDefeito: 'if (senha.length < 8 || senha.length > 21) {\n  return "Tamanho inválido";\n}',
    codigoCorrigido: 'if (senha.length < 8 || senha.length > 20) {\n  return "Tamanho inválido";\n}',
    fixacao: 'Por que testar 7 e 8 caracteres acrescenta informação a um teste com senha de 12 caracteres? Porque os defeitos costumam se esconder nas fronteiras (< ou <=, 20 ou 21). Um valor no meio da faixa nunca revela esse tipo de erro.'
  }
};
