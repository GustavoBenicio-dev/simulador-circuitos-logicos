// =================================================================
// DADOS DAS PORTAS LÓGICAS
// Cada objeto representa uma porta com símbolo, número de entradas,
// função lógica e função que gera a expressão booleana em texto
// =================================================================

const GATES = [

    {
        id: 'AND',
        // Identificador único da porta usado pelo JavaScript

        name: 'AND',
        // Nome exibido na interface

        sym: '&',
        // Símbolo exibido no card da porta

        inputs: 2,
        // Número de entradas que a porta recebe

        fn: (a, b) => a & b,
        // Função lógica: retorna 1 somente quando A e B são 1

        expr: (vs) => `${vs[0]} AND ${vs[1]}`
        // Função que gera a expressão booleana em texto
    },

    {
        id: 'OR',
        name: 'OR',
        sym: '≥1',
        inputs: 2,
        fn: (a, b) => a | b,
        // Retorna 1 quando pelo menos uma entrada é 1
        expr: (vs) => `${vs[0]} OR ${vs[1]}`
    },

    {
        id: 'NOT',
        name: 'NOT',
        sym: '¬',
        inputs: 1,
        // Porta NOT recebe apenas 1 entrada
        fn: (a) => a ^ 1,
        // XOR com 1 inverte o bit: 0 vira 1, 1 vira 0
        expr: (vs) => `NOT ${vs[0]}`
    },

    {
        id: 'NAND',
        name: 'NAND',
        sym: '↑',
        inputs: 2,
        fn: (a, b) => (a & b) ^ 1,
        // AND seguido de inversão — oposto do AND
        expr: (vs) => `NOT (${vs[0]} AND ${vs[1]})`
    },

    {
        id: 'NOR',
        name: 'NOR',
        sym: '↓',
        inputs: 2,
        fn: (a, b) => (a | b) ^ 1,
        // OR seguido de inversão — oposto do OR
        expr: (vs) => `NOT (${vs[0]} OR ${vs[1]})`
    },

    {
        id: 'XOR',
        name: 'XOR',
        sym: '⊕',
        inputs: 2,
        fn: (a, b) => a ^ b,
        // Retorna 1 somente quando as entradas são DIFERENTES
        expr: (vs) => `${vs[0]} XOR ${vs[1]}`
    },

    {
        id: 'XNOR',
        name: 'XNOR',
        sym: '⊙',
        inputs: 2,
        fn: (a, b) => (a ^ b) ^ 1,
        // Inverso do XOR: retorna 1 quando as entradas são IGUAIS
        expr: (vs) => `NOT (${vs[0]} XOR ${vs[1]})`
    },

];

// =================================================================
// VARIÁVEIS GLOBAIS — COMBINACIONAL
// =================================================================

let selGate = GATES[0];
// Porta lógica atualmente selecionada — começa com AND

let combVals = { A: 0, B: 0, C: 0 };
// Valores atuais das entradas A, B e C (0 = desligado, 1 = ligado)

let activeTruthRow = -1;
// Índice da linha ativa na tabela verdade (-1 = nenhuma clicada ainda)

let customRowVals = {};
// Armazena os valores editados pelo usuário em cada linha da tabela
// Só é resetado quando muda o número de entradas (ex: AND→NOT)

let lastGateInputCount = 2;
// Guarda quantas entradas tinha a porta anterior
// Usado para detectar se é necessário resetar customRowVals

// =================================================================
// VARIÁVEIS GLOBAIS — EXPRESSÃO BOOLEANA
// =================================================================

let exprVars = [];
// Lista de variáveis detectadas na expressão (ex: ['A','B','C'])

let exprFn = null;
// Função JavaScript gerada dinamicamente a partir da expressão

let exprVarVals = {};
// Objeto com o valor atual de cada variável (ex: { A: 0, B: 1 })

// =================================================================
// VARIÁVEIS GLOBAIS — FLIP-FLOPS
// =================================================================

let ffType = 'SR';
// Tipo de flip-flop selecionado atualmente

let ffQ = 0;
// Estado atual Q do flip-flop (começa em 0)

let ffLog = [];
// Histórico das transições de estado (lista de strings)

let ffVals = { S: 0, R: 0, D: 0, J: 0, K: 0 };
// Valores atuais de todas as entradas possíveis dos flip-flops

// =================================================================
// VARIÁVEIS GLOBAIS — TABELA INTERATIVA (ABA EDUCATIVA)
// =================================================================

let interCustomVals = {};
// Valores customizados de cada linha da tabela interativa educativa
// Não é resetado ao trocar de porta — apenas ao mudar nº de variáveis

let lastInterInputCount = 2;
// Guarda quantas entradas tinha a porta anterior na tabela interativa

// =================================================================
// DADOS DOS FLIP-FLOPS
// =================================================================

const FF_INFO = {

    SR: {
        desc: 'Set-Reset: S=1 seta Q para 1 (Set). R=1 reseta Q para 0 (Reset). S=R=1 gera estado inválido/indeterminado.',
        // Descrição didática exibida na interface

        inputs: ['S', 'R'],
        // Entradas do flip-flop SR

        transition: [
            ['0', '0', 'Q (sem mudança)'],
            ['0', '1', '0 (Reset)'],
            ['1', '0', '1 (Set)'],
            ['1', '1', '⚠ Inválido'],
        ],
        // Tabela de transição: cada linha é [entrada1, entrada2, próximo estado]

        next: (q, s, r) => s && r ? -1 : s ? 1 : r ? 0 : q
        // S=R=1 → inválido; S=1 → Set; R=1 → Reset; nenhum → mantém Q
    },

    D: {
        desc: 'Data Flip-Flop: na borda de subida do clock, a saída Q assume o valor da entrada D. Simples e sem estado inválido.',

        inputs: ['D'],
        // Apenas uma entrada: D

        transition: [
            ['0', 'Q = 0'],
            ['1', 'Q = 1'],
        ],
        // Na borda do clock, Q simplesmente assume o valor de D

        next: (q, d) => d
        // Próximo estado é sempre igual ao valor de D
    },

    JK: {
        desc: 'J-K: J=1 seta (Q→1), K=1 reseta (Q→0), J=K=1 inverte o estado atual (toggle). Nunca gera estado inválido.',

        inputs: ['J', 'K'],
        // Duas entradas: J e K

        transition: [
            ['0', '0', 'Q (sem mudança)'],
            ['0', '1', '0 (Reset)'],
            ['1', '0', '1 (Set)'],
            ['1', '1', 'Q̄ (Toggle)'],
        ],

        next: (q, j, k) => j && k ? q ^ 1 : j ? 1 : k ? 0 : q
        // J=K=1 → toggle; J=1 → Set; K=1 → Reset; nenhum → mantém Q
    }

};

// =================================================================
// FUNÇÃO: NAVEGAÇÃO ENTRE ABAS
// =================================================================

function showTab(t) {
    // Recebe o nome da aba e alterna a visibilidade dos painéis

    document.querySelectorAll('.tab').forEach(btn => {
        const fn = btn.getAttribute('onclick');
        btn.classList.toggle('active', fn && fn.includes("'" + t + "'"));
        // compara o onclick do botão com o nome da aba — não depende mais de ordem
    });

    document.querySelectorAll('.panel').forEach(p => {
        p.classList.remove('active');
        // esconde todos os painéis
    });

    document.getElementById('tab-' + t).classList.add('active');
    // mostra apenas o painel da aba clicada
}

// =================================================================
// COMBINACIONAL — grade de seleção de portas
// =================================================================

function buildGateGrid() {
    // Gera os cards clicáveis de seleção de porta na interface

    document.getElementById('gate-grid').innerHTML = GATES.map(g => `
        <div class="gate-card ${g.id === selGate.id ? 'selected' : ''}"
            onclick="selectGate('${g.id}')">
            <div class="gate-sym">${g.sym}</div>
            <div class="gate-name">${g.name}</div>
        </div>`).join('');
    // Gera um card para cada porta; adiciona 'selected' apenas na porta ativa
}

function selectGate(id) {
    // Chamada ao clicar em um card de porta lógica

    const newGate       = GATES.find(g => g.id === id);
    // Encontra o objeto da nova porta pelo id

    const newInputCount = newGate.inputs;
    // Guarda o número de entradas da nova porta

    if (newInputCount !== lastGateInputCount) {
        customRowVals  = {};
        activeTruthRow = -1;
        // Reseta os valores customizados pois o número de entradas mudou
        // (ex: AND tem 2 entradas, NOT tem 1 — os índices seriam incompatíveis)
    }

    lastGateInputCount = newInputCount;
    // Atualiza o contador para a próxima troca de porta

    selGate = newGate;
    // Atualiza a porta selecionada globalmente

    if (activeTruthRow >= 0 && customRowVals[activeTruthRow]) {
        const vars = selGate.inputs === 1 ? ['A'] : ['A', 'B'];
        vars.forEach((v, j) => { combVals[v] = customRowVals[activeTruthRow][j]; });
        // Sincroniza combVals com a linha ativa se o usuário tiver editado valores
    }

    buildGateGrid();
    // Redesenha a grade com o novo destaque de seleção

    buildInputs();
    // Reconstrói os botões de entrada conforme a nova porta

    updateComb();
    // Recalcula e atualiza todos os elementos visuais
}

// =================================================================
// COMBINACIONAL — botões de toggle de entrada
// =================================================================

function buildInputs() {
    // Constrói os botões de toggle para cada entrada da porta atual

    const names = selGate.inputs === 1 ? ['A'] : ['A', 'B'];
    // Porta NOT usa só A; as demais usam A e B

    document.getElementById('inputs-area').innerHTML = names.map(n => `
        <button class="toggle-btn ${combVals[n] ? 'on' : ''}"
                onclick="toggleIn('${n}')">
            ${n} = ${combVals[n]}
        </button>`).join('');
    // Cada botão mostra o nome e valor atual da variável
}

function toggleIn(n) {
    // Alterna o valor da entrada n entre 0 e 1

    combVals[n] ^= 1;
    // XOR com 1 inverte o bit: 0 vira 1 e 1 vira 0

    if (activeTruthRow >= 0) {
        // Sincroniza o valor alterado na linha ativa da tabela verdade
        const vars = selGate.inputs === 1 ? ['A'] : ['A', 'B'];
        if (!customRowVals[activeTruthRow]) {
            customRowVals[activeTruthRow] = vars.map(v => combVals[v]);
            // Inicializa os valores customizados se ainda não existirem
        } else {
            const idx = vars.indexOf(n);
            if (idx >= 0) customRowVals[activeTruthRow][idx] = combVals[n];
            // Atualiza apenas o bit da variável que foi alterada
        }
    }

    buildInputs();
    // Atualiza a aparência dos botões

    updateComb();
    // Recalcula a saída e atualiza todos os elementos visuais
}

// =================================================================
// COMBINACIONAL — atualização geral
// =================================================================

function updateComb() {
    // Recalcula a saída e atualiza todos os elementos da aba combinacional

    const vars = selGate.inputs === 1 ? ['A'] : ['A', 'B'];
    // Nomes das variáveis conforme a porta selecionada

    const args = vars.map(v => combVals[v]);
    // Valores atuais das entradas como array

    const out = selGate.fn(...args);
    // Aplica a função lógica da porta com os valores atuais

    const el = document.getElementById('comb-out');
    el.textContent = out;
    // Exibe o valor da saída (0 ou 1)

    el.className = 'result-val ' + (out ? 'one' : 'zero');
    // Aplica classe 'one' (verde) ou 'zero' (vermelho) conforme o resultado

    document.getElementById('comb-expr').textContent =
        selGate.expr(vars) + ' = ' + out;
    // Exibe a expressão booleana com o resultado atual

    drawSwitchingCircuit(vars, out);
    // Desenha o diagrama de chaveamento (circuito de comutação) — NOVO

    drawCircuit(vars, out);
    // Redesenha o diagrama SVG IEEE do circuito

    buildTruthTable();
    // Regenera a tabela verdade mantendo os valores customizados

    buildStepByStep(vars, out);
    // Atualiza o passo a passo explicativo
}

// =================================================================
// CIRCUITO DE CHAVEAMENTO (COMUTAÇÃO) — NOVO
// Representa a lógica booleana usando chaves (interruptores) e lâmpada
// AND = chaves em série; OR = chaves em paralelo; NOT = chave invertida
// =================================================================

function drawSwitchingCircuit(vars, out) {
    // Desenha o diagrama de chaveamento correspondente à porta selecionada
    // Cada porta tem sua representação com interruptores e lâmpada

    const gate = selGate.id;
    // Id da porta selecionada atualmente

    const A = combVals[vars[0]];
    // Valor atual da entrada A (0 ou 1)

    const B = vars.length > 1 ? combVals[vars[1]] : null;
    // Valor atual da entrada B — null para porta NOT que tem só 1 entrada

    const w = 500, h = 120;
    // Largura e altura do SVG de chaveamento

    let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px">`;
    // Abre o SVG com viewport responsiva

    const wireColor = out ? '#3fb950' : '#8b949e';
    // Cor do fio principal: verde se a corrente passa (saída=1), cinza se não passa

    const lampColor = out ? '#f0c040' : '#30363d';
    // Cor da lâmpada: amarelo se acesa (saída=1), cinza escuro se apagada

    const lampGlow = out ? 'drop-shadow(0 0 6px #f0c040)' : 'none';
    // Efeito de brilho na lâmpada quando está acesa

    // ── FONTE DE TENSÃO (bateria) à esquerda ──────────────────────
    svg += `<line x1="20" y1="30" x2="20" y2="90" stroke="#58a6ff" stroke-width="2"/>`;
    // Linha vertical representando a bateria/fonte de tensão

    svg += `<line x1="12" y1="40" x2="28" y2="40" stroke="#58a6ff" stroke-width="3"/>`;
    // Linha horizontal longa — polo positivo da bateria

    svg += `<line x1="15" y1="50" x2="25" y2="50" stroke="#58a6ff" stroke-width="1.5"/>`;
    // Linha horizontal curta — polo negativo da bateria

    svg += `<line x1="12" y1="60" x2="28" y2="60" stroke="#58a6ff" stroke-width="3"/>`;
    // Segunda linha positiva (bateria com dois estágios para visual)

    svg += `<line x1="15" y1="70" x2="25" y2="70" stroke="#58a6ff" stroke-width="1.5"/>`;
    // Segunda linha negativa

    svg += `<text x="20" y="100" text-anchor="middle" font-size="9"
            font-family="sans-serif" fill="#8b949e">V+</text>`;
    // Rótulo indicando o polo positivo da fonte

    // ── FIO SUPERIOR (da fonte até as chaves) ──────────────────────
    svg += `<line x1="20" y1="30" x2="60" y2="30" stroke="${wireColor}" stroke-width="2"/>`;
    // Fio saindo do polo positivo da bateria em direção às chaves

    if (gate === 'AND') {
        // AND: duas chaves em SÉRIE — a corrente só passa se A E B estiverem fechadas

        svg += drawSwitch(60, 30, A, 'A');
        // Chave A posicionada na parte superior do fio

        svg += drawSwitch(160, 30, B, 'B');
        // Chave B em série após a chave A

        svg += `<line x1="260" y1="30" x2="340" y2="30" stroke="${wireColor}" stroke-width="2"/>`;
        // Fio conectando a segunda chave à lâmpada

        svg += drawLamp(360, 30, out, lampColor, lampGlow);
        // Lâmpada no final do circuito

        svg += `<line x1="390" y1="30" x2="420" y2="30" stroke="${wireColor}" stroke-width="2"/>`;
        // Fio após a lâmpada até o retorno

        svg += `<line x1="420" y1="30" x2="420" y2="90" stroke="${wireColor}" stroke-width="2"/>`;
        // Fio vertical de retorno ao polo negativo

        svg += `<line x1="20" y1="90" x2="420" y2="90" stroke="${wireColor}" stroke-width="2"/>`;
        // Fio de retorno inferior (fechando o circuito)

        svg += `<text x="250" y="70" text-anchor="middle" font-size="10"
                font-family="sans-serif" fill="#8b949e">Série (AND)</text>`;
        // Rótulo explicando que chaves em série representam o AND

    } else if (gate === 'OR') {
        // OR: duas chaves em PARALELO — a corrente passa se A OU B estiver fechada

        svg += `<line x1="60" y1="30" x2="60" y2="55" stroke="${wireColor}" stroke-width="2"/>`;
        // Bifurcação superior — fio para o ramo da chave A

        svg += `<line x1="60" y1="30" x2="60" y2="5" stroke="${wireColor}" stroke-width="2"/>`;
        // Bifurcação inferior — fio para o ramo da chave B

        svg += drawSwitch(60, 55, A, 'A');
        // Chave A no ramo superior do paralelo

        svg += drawSwitch(60, 5, B, 'B');
        // Chave B no ramo inferior do paralelo

        svg += `<line x1="160" y1="55" x2="220" y2="55" stroke="${A ? '#3fb950' : '#8b949e'}" stroke-width="2"/>`;
        // Fio saindo da chave A — verde se A está fechada

        svg += `<line x1="160" y1="5" x2="220" y2="5" stroke="${B ? '#3fb950' : '#8b949e'}" stroke-width="2"/>`;
        // Fio saindo da chave B — verde se B está fechada

        svg += `<line x1="220" y1="5" x2="220" y2="55" stroke="${wireColor}" stroke-width="2"/>`;
        // Fio vertical reunindo os dois ramos do paralelo

        svg += `<line x1="220" y1="30" x2="300" y2="30" stroke="${wireColor}" stroke-width="2"/>`;
        // Fio após a junção dos ramos indo para a lâmpada

        svg += drawLamp(320, 30, out, lampColor, lampGlow);
        // Lâmpada no final do circuito

        svg += `<line x1="350" y1="30" x2="420" y2="30" stroke="${wireColor}" stroke-width="2"/>`;
        // Fio após a lâmpada

        svg += `<line x1="420" y1="30" x2="420" y2="90" stroke="${wireColor}" stroke-width="2"/>`;
        // Fio de retorno vertical

        svg += `<line x1="20" y1="90" x2="420" y2="90" stroke="${wireColor}" stroke-width="2"/>`;
        // Fio de retorno inferior fechando o circuito

        svg += `<text x="250" y="90" text-anchor="middle" font-size="10"
                font-family="sans-serif" fill="#8b949e">Paralelo (OR)</text>`;
        // Rótulo explicando que chaves em paralelo representam o OR

    } else if (gate === 'NOT') {
        // NOT: uma chave normalmente fechada (NC) — quando A=1 a chave ABRE e corta a corrente

        svg += drawSwitchNC(60, 30, A, 'A');
        // Chave normalmente fechada — lógica invertida em relação às outras portas

        svg += `<line x1="160" y1="30" x2="300" y2="30" stroke="${wireColor}" stroke-width="2"/>`;
        // Fio da chave até a lâmpada

        svg += drawLamp(320, 30, out, lampColor, lampGlow);
        // Lâmpada

        svg += `<line x1="350" y1="30" x2="420" y2="30" stroke="${wireColor}" stroke-width="2"/>`;
        svg += `<line x1="420" y1="30" x2="420" y2="90" stroke="${wireColor}" stroke-width="2"/>`;
        svg += `<line x1="20" y1="90" x2="420" y2="90" stroke="${wireColor}" stroke-width="2"/>`;

        svg += `<text x="110" y="70" text-anchor="middle" font-size="10"
                font-family="sans-serif" fill="#8b949e">Chave NC (NOT)</text>`;
        // Rótulo explicando que NC (normalmente fechada) representa o NOT

    } else if (gate === 'NAND') {
        // NAND: chaves em série + lâmpada com lógica invertida (acende quando AND=0)

        svg += drawSwitch(60, 30, A, 'A');
        // Chave A em série

        svg += drawSwitch(160, 30, B, 'B');
        // Chave B em série

        svg += `<line x1="260" y1="30" x2="300" y2="30" stroke="${wireColor}" stroke-width="2"/>`;
        // Fio das chaves à lâmpada

        svg += drawLamp(320, 30, out, lampColor, lampGlow);
        // Lâmpada — acende quando NOT(A AND B) = 1

        svg += `<line x1="350" y1="30" x2="420" y2="30" stroke="${wireColor}" stroke-width="2"/>`;
        svg += `<line x1="420" y1="30" x2="420" y2="90" stroke="${wireColor}" stroke-width="2"/>`;
        svg += `<line x1="20" y1="90" x2="420" y2="90" stroke="${wireColor}" stroke-width="2"/>`;

        svg += `<text x="160" y="70" text-anchor="middle" font-size="10"
                font-family="sans-serif" fill="#8b949e">Série + inversão (NAND)</text>`;
        // Rótulo explicando que NAND é AND com saída invertida

    } else if (gate === 'NOR') {
        // NOR: chaves em paralelo + lâmpada com lógica invertida (acende quando OR=0)

        svg += `<line x1="60" y1="30" x2="60" y2="55" stroke="${wireColor}" stroke-width="2"/>`;
        svg += `<line x1="60" y1="30" x2="60" y2="5" stroke="${wireColor}" stroke-width="2"/>`;

        svg += drawSwitch(60, 55, A, 'A');
        // Chave A no ramo superior

        svg += drawSwitch(60, 5, B, 'B');
        // Chave B no ramo inferior

        svg += `<line x1="160" y1="55" x2="220" y2="55" stroke="${A ? '#3fb950' : '#8b949e'}" stroke-width="2"/>`;
        svg += `<line x1="160" y1="5" x2="220" y2="5" stroke="${B ? '#3fb950' : '#8b949e'}" stroke-width="2"/>`;
        svg += `<line x1="220" y1="5" x2="220" y2="55" stroke="${wireColor}" stroke-width="2"/>`;
        svg += `<line x1="220" y1="30" x2="300" y2="30" stroke="${wireColor}" stroke-width="2"/>`;

        svg += drawLamp(320, 30, out, lampColor, lampGlow);
        // Lâmpada — acende quando NOT(A OR B) = 1

        svg += `<line x1="350" y1="30" x2="420" y2="30" stroke="${wireColor}" stroke-width="2"/>`;
        svg += `<line x1="420" y1="30" x2="420" y2="90" stroke="${wireColor}" stroke-width="2"/>`;
        svg += `<line x1="20" y1="90" x2="420" y2="90" stroke="${wireColor}" stroke-width="2"/>`;

        svg += `<text x="250" y="90" text-anchor="middle" font-size="10"
                font-family="sans-serif" fill="#8b949e">Paralelo + inversão (NOR)</text>`;

    } else if (gate === 'XOR') {
        // XOR: combinação de série e paralelo — acende quando as entradas são diferentes
        // Implementado como (A série com B̄) paralelo com (Ā série com B)

        svg += `<line x1="60" y1="30" x2="60" y2="10" stroke="${wireColor}" stroke-width="2"/>`;
        // Bifurcação para o ramo superior

        svg += `<line x1="60" y1="30" x2="60" y2="55" stroke="${wireColor}" stroke-width="2"/>`;
        // Bifurcação para o ramo inferior

        svg += drawSwitch(60, 10, A, 'A');
        // Chave A no ramo superior (posição 1)

        svg += drawSwitchNC(155, 10, B, 'B̄');
        // Chave B normalmente fechada no ramo superior (B invertido)

        svg += drawSwitchNC(60, 55, A, 'Ā');
        // Chave A normalmente fechada no ramo inferior (A invertido)

        svg += drawSwitch(155, 55, B, 'B');
        // Chave B no ramo inferior (posição 2)

        svg += `<line x1="255" y1="10" x2="280" y2="10" stroke="${(A && !B) ? '#3fb950' : '#8b949e'}" stroke-width="2"/>`;
        // Fio do ramo superior — verde se A=1 e B=0 (única combinação que liga esse ramo)

        svg += `<line x1="255" y1="55" x2="280" y2="55" stroke="${(!A && B) ? '#3fb950' : '#8b949e'}" stroke-width="2"/>`;
        // Fio do ramo inferior — verde se A=0 e B=1

        svg += `<line x1="280" y1="10" x2="280" y2="55" stroke="${wireColor}" stroke-width="2"/>`;
        // Fio vertical reunindo os dois ramos

        svg += `<line x1="280" y1="30" x2="310" y2="30" stroke="${wireColor}" stroke-width="2"/>`;
        // Fio para a lâmpada

        svg += drawLamp(325, 30, out, lampColor, lampGlow);
        // Lâmpada — acende quando as entradas são diferentes

        svg += `<line x1="355" y1="30" x2="420" y2="30" stroke="${wireColor}" stroke-width="2"/>`;
        svg += `<line x1="420" y1="30" x2="420" y2="90" stroke="${wireColor}" stroke-width="2"/>`;
        svg += `<line x1="20" y1="90" x2="420" y2="90" stroke="${wireColor}" stroke-width="2"/>`;

        svg += `<text x="200" y="90" text-anchor="middle" font-size="10"
                font-family="sans-serif" fill="#8b949e">Série-Paralelo (XOR)</text>`;
        // Rótulo explicando a estrutura mista do XOR

    } else if (gate === 'XNOR') {
        // XNOR: inverso do XOR — acende quando as entradas são iguais
        // Implementado como (A série com B) paralelo com (Ā série com B̄)

        svg += `<line x1="60" y1="30" x2="60" y2="10" stroke="${wireColor}" stroke-width="2"/>`;
        svg += `<line x1="60" y1="30" x2="60" y2="55" stroke="${wireColor}" stroke-width="2"/>`;

        svg += drawSwitch(60, 10, A, 'A');
        // Chave A normal no ramo superior

        svg += drawSwitch(155, 10, B, 'B');
        // Chave B normal no ramo superior (A e B iguais a 1 → liga)

        svg += drawSwitchNC(60, 55, A, 'Ā');
        // Chave A invertida no ramo inferior

        svg += drawSwitchNC(155, 55, B, 'B̄');
        // Chave B invertida no ramo inferior (A e B iguais a 0 → liga)

        svg += `<line x1="255" y1="10" x2="280" y2="10" stroke="${(A && B) ? '#3fb950' : '#8b949e'}" stroke-width="2"/>`;
        // Fio do ramo superior — verde se A=1 e B=1

        svg += `<line x1="255" y1="55" x2="280" y2="55" stroke="${(!A && !B) ? '#3fb950' : '#8b949e'}" stroke-width="2"/>`;
        // Fio do ramo inferior — verde se A=0 e B=0

        svg += `<line x1="280" y1="10" x2="280" y2="55" stroke="${wireColor}" stroke-width="2"/>`;
        svg += `<line x1="280" y1="30" x2="310" y2="30" stroke="${wireColor}" stroke-width="2"/>`;

        svg += drawLamp(325, 30, out, lampColor, lampGlow);
        // Lâmpada — acende quando as entradas são iguais

        svg += `<line x1="355" y1="30" x2="420" y2="30" stroke="${wireColor}" stroke-width="2"/>`;
        svg += `<line x1="420" y1="30" x2="420" y2="90" stroke="${wireColor}" stroke-width="2"/>`;
        svg += `<line x1="20" y1="90" x2="420" y2="90" stroke="${wireColor}" stroke-width="2"/>`;

        svg += `<text x="200" y="90" text-anchor="middle" font-size="10"
                font-family="sans-serif" fill="#8b949e">Série-Paralelo (XNOR)</text>`;
    }

    svg += `</svg>`;
    // Fecha o SVG

    document.getElementById('switching-area').innerHTML = svg;
    // Insere o diagrama de chaveamento no container HTML
}

// =================================================================
// AUXILIARES DO CHAVEAMENTO — desenho das chaves e lâmpada
// =================================================================

function drawSwitch(x, y, closed, label) {
    // Desenha uma chave normalmente aberta (NA)
    // closed=1: chave fechada (corrente passa); closed=0: chave aberta
    // x,y: posição inicial da chave; label: nome da variável

    const color = closed ? '#3fb950' : '#f85149';
    // Verde se fechada, vermelho se aberta

    let s = '';

    s += `<line x1="${x}" y1="${y}" x2="${x + 30}" y2="${y}"
            stroke="${color}" stroke-width="2"/>`;
    // Fio de entrada da chave

    if (closed) {
        s += `<line x1="${x + 30}" y1="${y}" x2="${x + 70}" y2="${y}"
            stroke="${color}" stroke-width="2"/>`;
        // Chave fechada: fio contínuo (corrente passa)
    } else {
        s += `<line x1="${x + 30}" y1="${y}" x2="${x + 65}" y2="${y - 18}"
            stroke="${color}" stroke-width="2"/>`;
        // Chave aberta: fio inclinado para cima (corrente não passa)
    }

    s += `<line x1="${x + 70}" y1="${y}" x2="${x + 100}" y2="${y}"
        stroke="${color}" stroke-width="2"/>`;
    // Fio de saída da chave

    s += `<circle cx="${x + 30}" cy="${y}" r="3" fill="${color}"/>`;
    // Ponto de contato esquerdo da chave

    s += `<circle cx="${x + 70}" cy="${y}" r="3" fill="${color}"/>`;
    // Ponto de contato direito da chave

    s += `<text x="${x + 50}" y="${y + 18}" text-anchor="middle"
        font-size="10" font-family="monospace" fill="${color}">${label}=${closed ? 1 : 0}</text>`;
    // Rótulo abaixo da chave com nome e valor atual

    return s;
    // Retorna o SVG da chave
}

function drawSwitchNC(x, y, val, label) {
    // Desenha uma chave normalmente fechada (NC) — lógica invertida
    // val=0: chave NC fechada (corrente passa); val=1: chave NC aberta
    // Usada para representar NOT e nas combinações de XOR/XNOR

    const closed = val === 0;
    // Chave NC fecha quando val=0 (lógica inversa da chave normal)

    const color = closed ? '#3fb950' : '#f85149';
    // Verde se fechada (val=0), vermelho se aberta (val=1)

    let s = '';

    s += `<line x1="${x}" y1="${y}" x2="${x + 30}" y2="${y}"
            stroke="${color}" stroke-width="2"/>`;
    // Fio de entrada

    if (closed) {
        s += `<line x1="${x + 30}" y1="${y}" x2="${x + 70}" y2="${y}"
            stroke="${color}" stroke-width="2"/>`;
        // Fechada: fio contínuo
    } else {
        s += `<line x1="${x + 30}" y1="${y}" x2="${x + 65}" y2="${y - 18}"
            stroke="${color}" stroke-width="2"/>`;
        // Aberta: fio inclinado
    }

    s += `<line x1="${x + 70}" y1="${y}" x2="${x + 100}" y2="${y}"
        stroke="${color}" stroke-width="2"/>`;
    // Fio de saída

    s += `<circle cx="${x + 30}" cy="${y}" r="3" fill="${color}"/>`;
    // Ponto de contato esquerdo

    s += `<circle cx="${x + 70}" cy="${y}" r="3" fill="${color}"/>`;
    // Ponto de contato direito

    s += `<line x1="${x + 45}" y1="${y + 6}" x2="${x + 55}" y2="${y - 6}"
        stroke="${color}" stroke-width="1.5"/>`;
    // Linha diagonal sobre a chave indicando que é NC (normalmente fechada)

    s += `<text x="${x + 50}" y="${y + 18}" text-anchor="middle"
        font-size="10" font-family="monospace" fill="${color}">${label}=${val}</text>`;
    // Rótulo com nome e valor atual

    return s;
}

function drawLamp(x, y, lit, lampColor, lampGlow) {
    // Desenha o símbolo da lâmpada (círculo com X interno)
    // lit=1: lâmpada acesa; lit=0: lâmpada apagada

    let s = '';

    s += `<circle cx="${x}" cy="${y}" r="16"
        fill="${lit ? 'rgba(240,196,64,0.15)' : '#0d1117'}"
        stroke="${lampColor}" stroke-width="2"
        style="filter:${lampGlow}"/>`;
    // Círculo externo da lâmpada com brilho quando acesa

    s += `<line x1="${x - 10}" y1="${y - 10}" x2="${x + 10}" y2="${y + 10}"
        stroke="${lampColor}" stroke-width="2"/>`;
    // Primeira linha do X interno da lâmpada

    s += `<line x1="${x + 10}" y1="${y - 10}" x2="${x - 10}" y2="${y + 10}"
        stroke="${lampColor}" stroke-width="2"/>`;
    // Segunda linha do X interno da lâmpada

    s += `<text x="${x}" y="${y + 30}" text-anchor="middle"
        font-size="10" font-family="sans-serif"
        fill="${lampColor}">${lit ? '💡 Acesa' : '○ Apagada'}</text>`;
    // Rótulo abaixo da lâmpada indicando seu estado atual

    return s;
}

// =================================================================
// CIRCUITO SVG — símbolo IEEE de cada porta lógica
// =================================================================

function drawGateSymbol(id, cx, cy, w, h) {
    // Gera o SVG do símbolo padronizado IEEE para cada tipo de porta
    // cx/cy = centro do símbolo; w/h = largura e altura

    const x = cx - w / 2;
    // Borda esquerda do símbolo

    const y = cy - h / 2;
    // Borda superior do símbolo

    const r = h / 2;
    // Raio usado nos arcos dos símbolos curvos

    const stroke = '#58a6ff';
    // Cor da borda — azul padrão do tema

    const fill   = '#1c2d3f';
    // Cor de preenchimento — azul escuro do tema

    const label  = '#79c0ff';
    // Cor do texto dentro do símbolo

    if (id === 'AND') return `
        <path d="M ${x} ${y} L ${x+w/2} ${y} A ${r} ${r} 0 0 1 ${x+w/2} ${y+h} L ${x} ${y+h} Z"
            fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <text x="${cx-w/6}" y="${cy+5}" text-anchor="middle" font-size="11" font-family="monospace" fill="${label}">AND</text>`;
    // Retângulo com semicírculo — padrão IEEE para AND

    if (id === 'OR') return `
        <path d="M ${x} ${y} Q ${x+w*.4} ${y} ${x+w} ${cy} Q ${x+w*.4} ${y+h} ${x} ${y+h} Q ${x+w*.25} ${cy} ${x} ${y} Z"
            fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <text x="${cx-2}" y="${cy+5}" text-anchor="middle" font-size="11" font-family="monospace" fill="${label}">OR</text>`;
    // Corpo côncavo com ponta — padrão IEEE para OR

    if (id === 'NOT') return `
        <path d="M ${x} ${y} L ${x+w-8} ${cy} L ${x} ${y+h} Z"
            fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <circle cx="${x+w-4}" cy="${cy}" r="5" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <text x="${x+w*.3}" y="${cy+5}" text-anchor="middle" font-size="11" font-family="monospace" fill="${label}">1</text>`;
    // Triângulo com bolinha — padrão IEEE para NOT

    if (id === 'NAND') return `
        <path d="M ${x} ${y} L ${x+w/2-8} ${y} A ${r} ${r} 0 0 1 ${x+w/2-8} ${y+h} L ${x} ${y+h} Z"
            fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <circle cx="${x+w/2-2}" cy="${cy}" r="5" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <text x="${cx-w/5}" y="${cy+5}" text-anchor="middle" font-size="11" font-family="monospace" fill="${label}">NAND</text>`;
    // AND com bolinha de inversão

    if (id === 'NOR') return `
        <path d="M ${x} ${y} Q ${x+w*.35} ${y} ${x+w-10} ${cy} Q ${x+w*.35} ${y+h} ${x} ${y+h} Q ${x+w*.25} ${cy} ${x} ${y} Z"
            fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <circle cx="${x+w-4}" cy="${cy}" r="5" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <text x="${cx-4}" y="${cy+5}" text-anchor="middle" font-size="11" font-family="monospace" fill="${label}">NOR</text>`;
    // OR com bolinha de inversão

    if (id === 'XOR') return `
        <path d="M ${x+8} ${y} Q ${x+w*.4+8} ${y} ${x+w} ${cy} Q ${x+w*.4+8} ${y+h} ${x+8} ${y+h} Q ${x+w*.25+8} ${cy} ${x+8} ${y} Z"
            fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <path d="M ${x} ${y} Q ${x+w*.2} ${cy} ${x} ${y+h}" fill="none" stroke="${stroke}" stroke-width="1.8"/>
        <text x="${cx}" y="${cy+5}" text-anchor="middle" font-size="11" font-family="monospace" fill="${label}">XOR</text>`;
    // OR deslocado + linha extra — padrão IEEE para XOR

    if (id === 'XNOR') return `
        <path d="M ${x+8} ${y} Q ${x+w*.35+8} ${y} ${x+w-10} ${cy} Q ${x+w*.35+8} ${y+h} ${x+8} ${y+h} Q ${x+w*.25+8} ${cy} ${x+8} ${y} Z"
            fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <path d="M ${x} ${y} Q ${x+w*.2} ${cy} ${x} ${y+h}" fill="none" stroke="${stroke}" stroke-width="1.8"/>
        <circle cx="${x+w-4}" cy="${cy}" r="5" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <text x="${cx-2}" y="${cy+5}" text-anchor="middle" font-size="11" font-family="monospace" fill="${label}">XNOR</text>`;
    // XOR com bolinha de inversão

    return '';
    // Retorno vazio para ids não reconhecidos
}

function drawCircuit(vars, out) {
    // Desenha o diagrama completo do circuito com fios, entradas e saída

    const w    = 500, h = 150;
    // Largura e altura do SVG em pixels

    const gate = selGate;
    const is1  = gate.inputs === 1;
    // Verifica se é porta de 1 entrada (NOT)

    let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px">`;
    // Abre o SVG com viewport responsiva

    const cx = 230, cy = h / 2, gw = 100, gh = 56, gx = cx - gw / 2;
    // Centro do símbolo, dimensões e borda esquerda calculada

    svg += drawGateSymbol(gate.id, cx, cy, gw, gh);
    // Insere o símbolo IEEE correspondente à porta selecionada

    if (is1) {
        // Porta NOT: uma única entrada centralizada verticalmente
        svg += `<line x1="70" y1="${cy}" x2="${gx}" y2="${cy}" stroke="#58a6ff" stroke-width="1.5"/>`;
        svg += `<circle cx="70" cy="${cy}" r="6" fill="${combVals[vars[0]] ? '#3fb950' : '#f85149'}"/>`;
        svg += `<text x="35" y="${cy+5}" text-anchor="middle" font-size="13" font-family="monospace" fill="#8b949e">${vars[0]}=${combVals[vars[0]]}</text>`;

    } else {
        // Portas de 2 entradas
        [0, 1].forEach(i => {
            const iy = cy - 14 + i * 28;
            // Posição vertical de cada entrada

            svg += `<line x1="90" y1="${iy}" x2="${gx}" y2="${iy}" stroke="#58a6ff" stroke-width="1.5"/>`;
            svg += `<circle cx="90" cy="${iy}" r="6" fill="${combVals[vars[i]] ? '#3fb950' : '#f85149'}"/>`;
            svg += `<text x="45" y="${iy+5}" text-anchor="middle" font-size="13" font-family="monospace" fill="#8b949e">${vars[i]}=${combVals[vars[i]]}</text>`;
        });
    }

    const outX = cx + gw / 2 + (['NOT','NAND','NOR','XNOR'].includes(gate.id) ? 6 : 0);
    // Ajusta a posição da linha de saída para portas com bolinha de inversão

    svg += `<line x1="${outX}" y1="${cy}" x2="${outX+80}" y2="${cy}" stroke="${out ? '#3fb950' : '#f85149'}" stroke-width="2"/>`;
    svg += `<circle cx="${outX+80}" cy="${cy}" r="6" fill="${out ? '#3fb950' : '#f85149'}"/>`;
    svg += `<text x="${outX+96}" y="${cy+5}" font-size="13" font-family="monospace" fill="#8b949e">S=${out}</text>`;
    svg += `</svg>`;

    document.getElementById('circuit-area').innerHTML = svg;
    // Insere o SVG completo no container HTML
}

// =================================================================
// TABELA VERDADE — células clicáveis com persistência
// =================================================================

function buildTruthTable() {
    // Gera a tabela verdade com células de entrada clicáveis
    // Os valores editados pelo usuário são preservados ao trocar de porta

    const vars = selGate.inputs === 1 ? ['A'] : ['A', 'B'];
    // Variáveis conforme a porta selecionada

    const n    = vars.length;
    // Número de variáveis de entrada

    const rows = 1 << n;
    // 2^n linhas: 2 entradas → 4 linhas, 1 entrada → 2 linhas

    let activeIdx = activeTruthRow;
    // Linha a ser destacada em azul

    if (activeIdx < 0) {
        // Se nenhuma linha foi clicada ainda, destaca a que bate com os valores atuais
        for (let i = 0; i < rows; i++) {
            const bits = vars.map((_, j) => (i >> (n - 1 - j)) & 1);
            if (bits.every((b, j) => b === combVals[vars[j]])) {
                activeIdx = i;
                break;
            }
        }
    }

    let html = '<table><tr>' + vars.map(v => `<th>${v}</th>`).join('') + '<th>S</th></tr>';
    // Cabeçalho da tabela

    for (let i = 0; i < rows; i++) {
        // Itera sobre cada linha da tabela

        const defaultBits = vars.map((_, j) => (i >> (n - 1 - j)) & 1);
        // Bits padrão desta linha em ordem binária crescente

        const bits = customRowVals[i] ? customRowVals[i] : defaultBits;
        // Usa valores customizados se o usuário os editou

        const out = selGate.fn(...bits);
        // Recalcula a saída com a porta atual

        const isHL = (i === activeIdx);
        // Linha ativa para destaque azul

        html += `<tr class="${isHL ? 'highlighted' : ''}" style="cursor:pointer" onclick="selectTruthRow(${i})">`;
        // Linha clicável

        bits.forEach((b, j) => {
            html += `<td class="cell-click ${b ? 'val1' : 'val0'}"
                        title="Clique para alternar"
                        onclick="toggleTruthCell(event, ${i}, ${j})">${b}</td>`;
            // Célula de entrada clicável individualmente
        });

        html += `<td class="out${out}">${out}</td></tr>`;
        // Célula de saída calculada automaticamente
    }

    html += '</table>';
    document.getElementById('truth-table-area').innerHTML = html;
    // Insere a tabela no container HTML
}

function selectTruthRow(rowIdx) {
    // Seleciona uma linha da tabela e sincroniza as entradas

    const vars = selGate.inputs === 1 ? ['A'] : ['A', 'B'];
    const n    = vars.length;

    const defaultBits = vars.map((_, j) => (rowIdx >> (n - 1 - j)) & 1);
    const bits = customRowVals[rowIdx] ? customRowVals[rowIdx] : defaultBits;

    activeTruthRow = rowIdx;
    // Atualiza a linha ativa globalmente

    vars.forEach((v, j) => { combVals[v] = bits[j]; });
    // Sincroniza os botões de entrada com os valores da linha

    buildInputs();
    updateComb();
}

function toggleTruthCell(event, rowIdx, colIdx) {
    // Inverte o bit de uma célula de entrada ao clicar

    event.stopPropagation();
    // Evita que o clique na célula dispare também o selectTruthRow()

    const vars = selGate.inputs === 1 ? ['A'] : ['A', 'B'];
    const n    = vars.length;

    const defaultBits = vars.map((_, j) => (rowIdx >> (n - 1 - j)) & 1);

    if (!customRowVals[rowIdx]) {
        customRowVals[rowIdx] = [...defaultBits];
        // Inicializa com o padrão antes de alterar
    }

    customRowVals[rowIdx][colIdx] ^= 1;
    // Inverte o bit da célula clicada

    activeTruthRow = rowIdx;
    // Mantém essa linha como ativa

    vars.forEach((v, j) => { combVals[v] = customRowVals[rowIdx][j]; });
    // Sincroniza os botões de entrada

    buildInputs();
    updateComb();
}

// =================================================================
// PASSO A PASSO — helpers de formatação HTML
// =================================================================

const b1  = t => `<span class="box1">${t}</span>`;
// Caixa verde para valores 1 (HIGH)

const b0  = t => `<span class="box0">${t}</span>`;
// Caixa vermelha para valores 0 (LOW)

const hi  = t => `<span class="hi">${t}</span>`;
// Texto azul monospace para nomes de variáveis

const v1  = t => `<span class="v1">${t}</span>`;
// Verde para resultado 1

const v0  = t => `<span class="v0">${t}</span>`;
// Vermelho para resultado 0

const vhi = t => `<span class="vhi">${t}</span>`;
// Verde para "HIGH" na conclusão

const vlo = t => `<span class="vlo">${t}</span>`;
// Vermelho para "LOW" na conclusão

const arrLine = (from, to, res) =>
    `<div class="arrow-line">${from}<span class="arr">→</span>${to}<span class="arr">=</span>${res}</div>`;
// Linha de cálculo com setas

const note = t => `<div class="note-box">💡 ${t}</div>`;
// Caixa amarela de dica

function mkStep(num, title, body) {
    // Monta um bloco de passo numerado com título e conteúdo

    return `<div class="step-box">
        <div class="step-head">
            <div class="step-num-badge">${num}</div>
            <div class="step-title">${title}</div>
        </div>
        <div class="step-body">${body}</div>
    </div>`;
}

function miniTruth(gate, inp) {
    // Gera uma mini tabela verdade destacando a linha atual

    const g    = GATES.find(x => x.id === gate);
    const n    = g.inputs;
    const rows = 1 << n;

    let heads = Array.from({ length: n }, (_, i) => `<th>${'ABCD'[i]}</th>`).join('') + '<th>S</th>';
    let body  = '';

    for (let i = 0; i < rows; i++) {
        const vs  = Array.from({ length: n }, (_, b) => (i >> (n - 1 - b)) & 1);
        const out = g.fn(...vs);
        const hl  = vs.every((v, j) => v === inp[j]);
        // Destaca a linha correspondente aos valores atuais

        body += `<tr class="${hl ? 'hl' : ''}">`
            + vs.map(v => `<td class="${v ? 't1' : 't0'}">${v}</td>`).join('')
            + `<td class="${out ? 't1' : 't0'}">${out}</td></tr>`;
    }

    return `<table class="truth-mini">
        <thead><tr>${heads}</tr></thead>
        <tbody>${body}</tbody>
    </table>`;
}

function buildStepByStep(vars, out) {
    // Gera a explicação passo a passo para a porta e valores atuais

    const A    = combVals[vars[0]];
    const B    = vars.length > 1 ? combVals[vars[1]] : null;
    const nA   = 'A', nB = 'B';
    const gate = selGate.id;
    let steps  = [];

    // ── NOT ──────────────────────────────────────────────────────
    if (gate === 'NOT') {

        steps.push(mkStep(1, 'Identificando a porta lógica',
            `<p>A porta <strong>NOT</strong> (inversor) possui <strong>apenas 1 entrada</strong> e 1 saída.</p>
            <p>Seu único trabalho é inverter o sinal: ${b1('1')} vira ${b0('0')} e vice-versa.</p>
            ${note('Símbolo matemático: S = Ā (barra sobre A = "NÃO A")')}`));

        steps.push(mkStep(2, 'Lendo a entrada',
            `<p>A entrada ${hi(nA)} está com o valor ${A ? b1('1 — HIGH') : b0('0 — LOW')}.</p>
            <p>• ${b1('1 = HIGH')} → tensão alta (ex: 5V)</p>
            <p>• ${b0('0 = LOW')}  → tensão baixa (0V)</p>`));

        steps.push(mkStep(3, 'Aplicando a operação NOT',
            `<p>A porta NOT <strong>inverte</strong> o sinal:</p>
            ${arrLine('NOT ' + (A ? b1(A) : b0(A)), '', out ? b1(out) : b0(out))}
            <p>NOT ${A ? b1(A) : b0(A)} = ${out ? b1(out) : b0(out)}</p>`));

        steps.push(mkStep(4, 'Verificando na tabela verdade',
            `<p>A linha destacada em azul é a combinação atual:</p>
            ${miniTruth(gate, [A])}`));

        steps.push(mkStep(5, 'Conclusão',
            `<p>Entrada ${hi(nA)} = ${A ? b1(1) : b0(0)} → inversão NOT → Saída = ${out ? b1(1) : b0(0)}</p>
            <p>O sinal de saída é ${out ? vhi('HIGH (1)') : vlo('LOW (0)')}.</p>`));
    }

    // ── AND ──────────────────────────────────────────────────────
    else if (gate === 'AND') {

        steps.push(mkStep(1, 'Identificando a porta lógica',
            `<p>A porta <strong>AND</strong> (E lógico) possui 2 entradas e 1 saída.</p>
            <p>Pense em duas chaves <em>em série</em>: a corrente só passa se as <strong>duas</strong> estiverem fechadas.</p>
            ${note('Símbolo matemático: S = A · B (ponto = multiplicação lógica)')}`));

        steps.push(mkStep(2, 'Lendo as entradas',
            `<p>• Entrada ${hi(nA)} = ${A ? b1('1 — HIGH') : b0('0 — LOW')}</p>
            <p>• Entrada ${hi(nB)} = ${B ? b1('1 — HIGH') : b0('0 — LOW')}</p>`));

        steps.push(mkStep(3, 'Regra fundamental da AND',
            `<p>A AND só produz ${b1('1')} quando <strong>TODAS</strong> as entradas são ${b1('1')}. Qualquer ${b0('0')} força a saída para ${b0('0')}.</p>
            ${miniTruth(gate, [A, B])}`));

        steps.push(mkStep(4, 'Calculando',
            `${arrLine(hi(nA) + ' AND ' + hi(nB), hi(A) + ' AND ' + hi(B), out ? b1(out) : b0(out))}
            <p>${(A && B)         ? `${b1('A=1')} e ${b1('B=1')} — as duas HIGH → AND = ${b1('1')}`
                : (A===0 && B===0) ? `${b0('A=0')} e ${b0('B=0')} — ambas LOW → AND = ${b0('0')}`
                : A===0            ? `${b0('A=0')} já força a saída para ${b0('0')} — AND exige todas em 1`
                :                    `${b0('B=0')} já força a saída para ${b0('0')} — AND exige todas em 1`}</p>`));

        steps.push(mkStep(5, 'Analogia com chaves em série',
            `<p>• Interruptor A = ${A ? '<span class="vhi">fechado ✓</span>' : '<span class="vlo">aberto ✗</span>'}</p>
            <p>• Interruptor B = ${B ? '<span class="vhi">fechado ✓</span>' : '<span class="vlo">aberto ✗</span>'}</p>
            <p>• Lâmpada = ${out ? vhi('ACESA (saída 1)') : vlo('APAGADA (saída 0)')}</p>
            ${note('Para acender (AND=1), os DOIS interruptores precisam estar fechados.')}`));

        steps.push(mkStep(6, 'Conclusão',
            `<p>${hi(nA + ' AND ' + nB)} = ${hi(A)} AND ${hi(B)} = ${out ? b1(out) : b0(out)}</p>
            <p>Saída ${out ? vhi('HIGH (1) — ambas as entradas eram 1') : vlo('LOW (0) — pelo menos uma entrada era 0')}.</p>`));
    }

    // ── OR ───────────────────────────────────────────────────────
    else if (gate === 'OR') {

        steps.push(mkStep(1, 'Identificando a porta lógica',
            `<p>A porta <strong>OR</strong> (OU lógico) possui 2 entradas e 1 saída.</p>
            <p>Pense em duas chaves <em>em paralelo</em>: a corrente passa se <strong>qualquer uma</strong> estiver fechada.</p>
            ${note('Símbolo matemático: S = A + B (sinal de adição = adição lógica)')}`));

        steps.push(mkStep(2, 'Lendo as entradas',
            `<p>• Entrada ${hi(nA)} = ${A ? b1('1 — HIGH') : b0('0 — LOW')}</p>
            <p>• Entrada ${hi(nB)} = ${B ? b1('1 — HIGH') : b0('0 — LOW')}</p>`));

        steps.push(mkStep(3, 'Regra fundamental da OR',
            `<p>A OR produz ${b1('1')} se <strong>PELO MENOS UMA</strong> entrada for ${b1('1')}. Só retorna ${b0('0')} quando <strong>todas</strong> são ${b0('0')}.</p>
            ${miniTruth(gate, [A, B])}`));

        steps.push(mkStep(4, 'Calculando',
            `${arrLine(hi(nA) + ' OR ' + hi(nB), hi(A) + ' OR ' + hi(B), out ? b1(out) : b0(out))}
            <p>${(A && B)         ? `${b1('A=1')} e ${b1('B=1')} — as duas HIGH → OR = ${b1('1')}`
                : (A===0 && B===0) ? `${b0('A=0')} e ${b0('B=0')} — única situação em que OR = ${b0('0')}`
                : A === 1          ? `${b1('A=1')} já basta → OR = ${b1('1')}`
                :                    `${b1('B=1')} já basta → OR = ${b1('1')}`}</p>`));

        steps.push(mkStep(5, 'Analogia com chaves em paralelo',
            `<p>• Interruptor A = ${A ? '<span class="vhi">fechado ✓</span>' : '<span class="vlo">aberto ✗</span>'}</p>
            <p>• Interruptor B = ${B ? '<span class="vhi">fechado ✓</span>' : '<span class="vlo">aberto ✗</span>'}</p>
            <p>• Lâmpada = ${out ? vhi('ACESA (saída 1)') : vlo('APAGADA (saída 0)')}</p>
            ${note('Em paralelo, basta UM interruptor fechado. Só apaga se os DOIS estiverem abertos.')}`));

        steps.push(mkStep(6, 'Conclusão',
            `<p>${hi(nA + ' OR ' + nB)} = ${hi(A)} OR ${hi(B)} = ${out ? b1(out) : b0(out)}</p>
            <p>Saída ${out ? vhi('HIGH (1) — pelo menos uma entrada era 1') : vlo('LOW (0) — as duas entradas eram 0')}.</p>`));
    }

    // ── NAND ─────────────────────────────────────────────────────
    else if (gate === 'NAND') {

        const andInt = A & B;

        steps.push(mkStep(1, 'Identificando a porta lógica',
            `<p>A porta <strong>NAND</strong> (Não-E) é uma AND seguida de NOT.</p>
            <p>É a <strong>porta universal</strong>: qualquer circuito pode ser feito só com NANDs.</p>
            ${note('Símbolo matemático: S = NOT(A · B) = (A · B)̄')}`));

        steps.push(mkStep(2, 'Lendo as entradas',
            `<p>• Entrada ${hi(nA)} = ${A ? b1('1 — HIGH') : b0('0 — LOW')}</p>
            <p>• Entrada ${hi(nB)} = ${B ? b1('1 — HIGH') : b0('0 — LOW')}</p>`));

        steps.push(mkStep(3, 'Estágio 1 — AND interno',
            `<p>Primeiro calculamos o AND:</p>
            ${arrLine(hi(nA) + ' AND ' + hi(nB), hi(A) + ' AND ' + hi(B), andInt ? b1(andInt) : b0(andInt))}
            <p>${(A && B) ? `Ambas ${b1('1')} → AND interno = ${b1('1')}` :
                            `Pelo menos uma ${b0('0')} → AND interno = ${b0('0')}`}</p>`));

        steps.push(mkStep(4, 'Estágio 2 — Inversão NOT',
            `<p>Invertemos o resultado do AND:</p>
            ${arrLine('NOT (' + (andInt ? b1(andInt) : b0(andInt)) + ')', '', out ? b1(out) : b0(out))}
            <p>NOT(${andInt ? b1(andInt) : b0(andInt)}) = ${out ? b1(out) : b0(out)}</p>`));

        steps.push(mkStep(5, 'Verificando na tabela verdade',
            `<p>A NAND é o oposto exato da AND:</p>
            ${miniTruth(gate, [A, B])}
            ${note('A NAND só dá 0 quando TODAS as entradas são 1.')}`));

        steps.push(mkStep(6, 'Conclusão',
            `<p>NAND(${hi(nA)}, ${hi(nB)}) = NOT(${hi(A)} AND ${hi(B)}) = NOT(${andInt ? b1(andInt) : b0(andInt)}) = ${out ? b1(out) : b0(out)}</p>
            <p>Saída ${out ? vhi('HIGH (1)') : vlo('LOW (0)')}.</p>`));
    }

    // ── NOR ──────────────────────────────────────────────────────
    else if (gate === 'NOR') {

        const orInt = A | B;

        steps.push(mkStep(1, 'Identificando a porta lógica',
            `<p>A porta <strong>NOR</strong> (Não-OU) é uma OR seguida de NOT.</p>
            <p>Assim como a NAND, também é uma <strong>porta universal</strong>.</p>
            ${note('Símbolo matemático: S = NOT(A + B) = (A + B)̄')}`));

        steps.push(mkStep(2, 'Lendo as entradas',
            `<p>• Entrada ${hi(nA)} = ${A ? b1('1 — HIGH') : b0('0 — LOW')}</p>
            <p>• Entrada ${hi(nB)} = ${B ? b1('1 — HIGH') : b0('0 — LOW')}</p>`));

        steps.push(mkStep(3, 'Estágio 1 — OR interno',
            `<p>Primeiro calculamos o OR:</p>
            ${arrLine(hi(nA) + ' OR ' + hi(nB), hi(A) + ' OR ' + hi(B), orInt ? b1(orInt) : b0(orInt))}
            <p>${(A || B) ? `Pelo menos uma ${b1('1')} → OR interno = ${b1('1')}` :
                            `Ambas ${b0('0')} → OR interno = ${b0('0')}`}</p>`));

        steps.push(mkStep(4, 'Estágio 2 — Inversão NOT',
            `<p>Invertemos o resultado do OR:</p>
            ${arrLine('NOT (' + (orInt ? b1(orInt) : b0(orInt)) + ')', '', out ? b1(out) : b0(out))}
            <p>NOT(${orInt ? b1(orInt) : b0(orInt)}) = ${out ? b1(out) : b0(out)}</p>`));

        steps.push(mkStep(5, 'Verificando na tabela verdade',
            `<p>A NOR é o oposto exato da OR:</p>
            ${miniTruth(gate, [A, B])}
            ${note('A NOR só dá 1 quando TODAS as entradas são 0.')}`));

        steps.push(mkStep(6, 'Conclusão',
            `<p>NOR(${hi(nA)}, ${hi(nB)}) = NOT(${hi(A)} OR ${hi(B)}) = NOT(${orInt ? b1(orInt) : b0(orInt)}) = ${out ? b1(out) : b0(out)}</p>
            <p>Saída ${out ? vhi('HIGH (1) — todas as entradas eram 0') : vlo('LOW (0) — pelo menos uma entrada era 1')}.</p>`));
    }

    // ── XOR ──────────────────────────────────────────────────────
    else if (gate === 'XOR') {

        steps.push(mkStep(1, 'Identificando a porta lógica',
            `<p>A porta <strong>XOR</strong> (OU Exclusivo) dá ${b1('1')} apenas quando as entradas são <strong>diferentes</strong>.</p>
            <p>Quando iguais, dá ${b0('0')}. É o "detector de diferença".</p>
            ${note('Símbolo matemático: S = A ⊕ B')}`));

        steps.push(mkStep(2, 'Lendo as entradas',
            `<p>• Entrada ${hi(nA)} = ${A ? b1('1 — HIGH') : b0('0 — LOW')}</p>
            <p>• Entrada ${hi(nB)} = ${B ? b1('1 — HIGH') : b0('0 — LOW')}</p>`));

        steps.push(mkStep(3, 'Regra do XOR',
            `<p>• Entradas <strong>diferentes</strong> (0,1 ou 1,0) → saída ${b1('1')}</p>
            <p>• Entradas <strong>iguais</strong> (0,0 ou 1,1) → saída ${b0('0')}</p>
            ${miniTruth(gate, [A, B])}`));

        steps.push(mkStep(4, 'Comparando as entradas',
            `<p>${hi(nA)} = ${hi(A)} e ${hi(nB)} = ${hi(B)}</p>
            <p>As entradas são ${A === B
                ? `<strong>IGUAIS</strong> (${hi(A)} = ${hi(B)}) → XOR = ${b0('0')}`
                : `<strong>DIFERENTES</strong> (${hi(A)} ≠ ${hi(B)}) → XOR = ${b1('1')}`}</p>`));

        steps.push(mkStep(5, 'Calculando',
            `${arrLine(hi(A) + ' XOR ' + hi(B), '', out ? b1(out) : b0(out))}
            <p>${A === B ? `Entradas iguais → ${b0('0')}` : `Entradas diferentes → ${b1('1')}`}</p>
            ${note('Dica: XOR também funciona como somador binário de 1 bit (sem carry).')}`));

        steps.push(mkStep(6, 'Conclusão',
            `<p>${hi(nA)} XOR ${hi(nB)} = ${hi(A)} ⊕ ${hi(B)} = ${out ? b1(out) : b0(out)}</p>
            <p>Saída ${out ? vhi('HIGH (1) — entradas diferentes') : vlo('LOW (0) — entradas iguais')}.</p>`));
    }

    // ── XNOR ─────────────────────────────────────────────────────
    else if (gate === 'XNOR') {

        const xorInt = A ^ B;

        steps.push(mkStep(1, 'Identificando a porta lógica',
            `<p>A porta <strong>XNOR</strong> (OU Exclusivo Negado) é um XOR seguido de NOT.</p>
            <p>Dá ${b1('1')} quando as entradas são <strong>iguais</strong> — "detector de igualdade".</p>
            ${note('Símbolo matemático: S = NOT(A ⊕ B) = A ⊙ B')}`));

        steps.push(mkStep(2, 'Lendo as entradas',
            `<p>• Entrada ${hi(nA)} = ${A ? b1('1 — HIGH') : b0('0 — LOW')}</p>
            <p>• Entrada ${hi(nB)} = ${B ? b1('1 — HIGH') : b0('0 — LOW')}</p>`));

        steps.push(mkStep(3, 'Estágio 1 — XOR interno',
            `<p>Calculamos primeiro o XOR:</p>
            ${arrLine(hi(A) + ' XOR ' + hi(B), '', xorInt ? b1(xorInt) : b0(xorInt))}
            <p>${A === B ? `Entradas ${b1('IGUAIS')} → XOR interno = ${b0('0')}` :
                            `Entradas ${b0('DIFERENTES')} → XOR interno = ${b1('1')}`}</p>`));

        steps.push(mkStep(4, 'Estágio 2 — Inversão NOT',
            `<p>Invertemos o XOR:</p>
            ${arrLine('NOT (' + (xorInt ? b1(xorInt) : b0(xorInt)) + ')', '', out ? b1(out) : b0(out))}
            <p>NOT(${xorInt ? b1(xorInt) : b0(xorInt)}) = ${out ? b1(out) : b0(out)}</p>`));

        steps.push(mkStep(5, 'Verificando na tabela verdade',
            `<p>A XNOR é o oposto exato do XOR:</p>
            ${miniTruth(gate, [A, B])}
            ${note('XNOR é usada como comparador de bits: saída 1 = bits iguais.')}`));

        steps.push(mkStep(6, 'Conclusão',
            `<p>XNOR(${hi(nA)}, ${hi(nB)}) = NOT(${hi(A)} ⊕ ${hi(B)}) = NOT(${xorInt ? b1(xorInt) : b0(xorInt)}) = ${out ? b1(out) : b0(out)}</p>
            <p>Saída ${out ? vhi('HIGH (1) — entradas iguais') : vlo('LOW (0) — entradas diferentes')}.</p>`));
    }

    const concl = `<div class="step-conclusion ${out ? 'one' : 'zero'}">
        Saída final: ${out ? b1('1 — HIGH') : b0('0 — LOW')}
    </div>`;
    // Bloco de conclusão com cor verde ou vermelha conforme o resultado

    document.getElementById('step-by-step-area').innerHTML =
        `<p class="section-title" style="margin-bottom:8px">Passo a passo</p>`
        + `<div class="step-wrap">${steps.join('')}${concl}</div>`;
    // Insere todo o passo a passo no container HTML
}

// =================================================================
// ABA EXPRESSÃO BOOLEANA
// =================================================================

function insertOp(op) {
    // Insere um operador no campo de texto na posição atual do cursor

    const inp = document.getElementById('bool-input');
    // Obtém o campo de texto

    const pos = inp.selectionStart || inp.value.length;
    // Posição atual do cursor

    const sep = inp.value.length && !inp.value.endsWith(' ') ? ' ' : '';
    // Adiciona espaço antes do operador se necessário

    inp.value = inp.value.slice(0, pos) + sep + op + ' ' + inp.value.slice(pos);
    // Insere o operador na posição do cursor

    inp.focus();
    // Retorna o foco ao campo de texto
}

function parseExpr(expr) {
    // Interpreta e normaliza a expressão digitada pelo usuário

    let norm = expr.toUpperCase()
        .replace(/\s*~&\s*/g, ' NAND ')
        // Substitui ~& por NAND
        .replace(/\s*~\|\s*/g, ' NOR ')
        // Substitui ~| por NOR
        .replace(/\s*&\s*/g, ' AND ')
        // Substitui & por AND
        .replace(/\s*\|\s*/g, ' OR ')
        // Substitui | por OR
        .replace(/\s*\^\s*/g, ' XOR ')
        // Substitui ^ por XOR
        .replace(/\s*!\s*/g, ' NOT ')
        // Substitui ! por NOT
        .replace(/\s+/g, ' ').trim();
        // Remove espaços extras

    const varSet = new Set(
        [...norm.matchAll(/\b([A-Z])\b/g)]
            .map(m => m[1])
            .filter(v => !['AND', 'OR', 'NOT', 'XOR', 'NAND', 'NOR'].includes(v))
    );
    // Extrai variáveis (letras que não são operadores)

    const vars = [...varSet].sort();
    // Ordena alfabeticamente

    return { norm, vars };
}

function buildExprFn(norm, vars) {
    // Converte a expressão normalizada em função JavaScript executável

    let js = norm
        .replace(/\bNAND\b/g, '_NAND_')
        // Protege NAND temporariamente
        .replace(/\bNOR\b/g, '_NOR_')
        // Protege NOR
        .replace(/\bNOT\b/g, '!')
        // NOT → operador de negação JS
        .replace(/\bAND\b/g, '&')
        // AND → operador bitwise &
        .replace(/\bOR\b/g, '|')
        // OR → operador bitwise |
        .replace(/\bXOR\b/g, '^')
        // XOR → operador bitwise ^
        .replace(/_NAND_/g, ' NAND ')
        // Restaura NAND
        .replace(/_NOR_/g, ' NOR ');
        // Restaura NOR

    js = js.replace(/(\w)\s+NAND\s+(\w)/g, '(!($1 & $2))');
    // Substitui NAND pela expressão equivalente JS

    js = js.replace(/(\w)\s+NOR\s+(\w)/g, '(!($1 | $2))');
    // Substitui NOR pela expressão equivalente JS

    return new Function(...vars, 'return +((' + js + ') & 1);');
    // Cria e retorna a função dinâmica
}

function evalExpr() {
    // Chamada ao clicar em "Calcular" ou pressionar Enter

    const raw = document.getElementById('bool-input').value;
    // Obtém o texto digitado

    if (!raw.trim()) return;
    // Ignora se vazio

    try {
        const { norm, vars } = parseExpr(raw);
        // Normaliza e extrai variáveis

        exprVars = vars;
        exprFn   = buildExprFn(norm, vars);
        exprFn(...vars.map(() => 0));
        // Testa a função para detectar erros de sintaxe

        exprVarVals = {};
        vars.forEach(v => exprVarVals[v] = 0);
        // Inicializa todas as variáveis em 0

        document.getElementById('expr-normalized').textContent = norm;
        document.getElementById('expr-result-area').style.display = 'block';
        // Exibe o painel de resultados

        buildExprInputs();
        buildExprTable();
        updateExprLive();

    } catch (e) {
        alert('Expressão inválida. Verifique a sintaxe.\nExemplo: (A AND B) OR NOT C');
    }
}

function buildExprInputs() {
    // Constrói os botões de toggle para cada variável da expressão

    document.getElementById('expr-vars-area').innerHTML = exprVars.map(v => `
        <button class="toggle-btn ${exprVarVals[v] ? 'on' : ''}"
                onclick="toggleExprVar('${v}')">
            ${v} = ${exprVarVals[v]}
        </button>`).join('');
    // Gera um botão para cada variável encontrada
}

function toggleExprVar(v) {
    // Alterna o valor de uma variável da expressão

    exprVarVals[v] ^= 1;
    // Inverte com XOR

    buildExprInputs();
    updateExprLive();
}

function updateExprLive() {
    // Recalcula a saída da expressão com os valores atuais

    if (!exprFn) return;

    const out = exprFn(...exprVars.map(v => exprVarVals[v]));
    // Aplica a função com os valores atuais

    const el = document.getElementById('expr-live-out');
    el.textContent = out;
    el.className   = 'result-val ' + (out ? 'one' : 'zero');
    // Verde (one) ou vermelho (zero)
}

function buildExprTable() {
    // Gera a tabela verdade completa para a expressão booleana

    const rows = 1 << exprVars.length;
    // 2^n combinações

    let html = `<table><tr>` + exprVars.map(v => `<th>${v}</th>`).join('') + `<th>S</th></tr>`;
    // Cabeçalho

    for (let i = 0; i < rows; i++) {

        const bits = exprVars.map((_, j) => (i >> (exprVars.length - 1 - j)) & 1);
        // Valores de cada variável nessa linha

        const out = exprFn(...bits);
        // Calcula a saída

        html += `<tr>`;
        html += bits.map(b => `<td>${b}</td>`).join('');
        html += `<td class="out${out}">${out}</td></tr>`;
    }

    html += `</table>`;
    document.getElementById('expr-truth-area').innerHTML = html;
    // Insere a tabela no container HTML
}

// =================================================================
// ABA SEQUENCIAL — FLIP-FLOPS
// =================================================================

function selectFF(type) {
    // Seleciona um tipo de flip-flop e reinicia o estado

    ffType = type;
    ffQ    = 0;
    ffLog  = [];
    // Reinicia tipo, estado e histórico

    ['SR', 'D', 'JK'].forEach(t => {
        document.getElementById('btn-' + t.toLowerCase()).className =
            t === type ? 'ff-active' : '';
        // Destaca o botão do tipo selecionado
    });

    document.getElementById('ff-desc').textContent = FF_INFO[type].desc;
    // Exibe a descrição do flip-flop selecionado

    buildFFInputs();
    renderFFState();
    buildFFTable();
    drawFFCircuit();
    drawStatesDiagram();
    // Inicializa todos os elementos visuais do flip-flop
}

function buildFFInputs() {
    // Cria os botões de toggle das entradas do flip-flop

    const inputs = FF_INFO[ffType].inputs;
    // Entradas do tipo atual

    document.getElementById('ff-inputs').innerHTML = inputs.map(n => `
        <button class="toggle-btn ${ffVals[n] ? 'on' : ''}"
                onclick="toggleFF('${n}')">
            ${n} = ${ffVals[n]}
        </button>`).join('');
    // Gera um botão para cada entrada do flip-flop
}

function toggleFF(n) {
    // Alterna o valor de uma entrada do flip-flop

    ffVals[n] ^= 1;
    // Inverte com XOR

    buildFFInputs();
    // Atualiza a aparência dos botões
}

function ffClock() {
    // Simula uma borda de subida do clock

    const ff   = FF_INFO[ffType];
    const args = [ffQ, ...ff.inputs.map(i => ffVals[i])];
    // Argumentos: Q atual e valores das entradas

    const next = ff.next(...args);
    // Calcula o próximo estado

    if (next === -1) {
        // Estado inválido: SR com S=R=1
        document.getElementById('ff-invalid').style.display = 'block';
        ffLog.unshift('⚠ Estado inválido — S=R=1 (comportamento indefinido)');

    } else {
        document.getElementById('ff-invalid').style.display = 'none';
        const prev = ffQ;
        ffQ = next;
        // Atualiza Q

        const ins = ff.inputs.map(i => `${i}=${ffVals[i]}`).join(', ');
        ffLog.unshift(`Clock ↑ | Entradas: ${ins} | Q: ${prev} → ${ffQ}`);
        // Registra a transição no histórico
    }

    if (ffLog.length > 6) ffLog.pop();
    // Mantém no máximo 6 entradas no histórico

    renderFFState();
    drawFFCircuit();
    drawStatesDiagram();
    // Atualiza todos os elementos visuais
}

function ffReset() {
    // Reinicia o flip-flop: Q = 0

    ffQ = 0;
    document.getElementById('ff-invalid').style.display = 'none';
    ffLog.unshift('↺ Reset manual — Q = 0');
    if (ffLog.length > 6) ffLog.pop();
    renderFFState();
    drawFFCircuit();
    drawStatesDiagram();
}

function renderFFState() {
    // Atualiza os elementos visuais do estado Q e Q-barra

    const qEl = document.getElementById('ff-q');
    qEl.textContent = ffQ;
    qEl.style.color = ffQ ? '#3fb950' : '#f85149';
    // Verde para Q=1, vermelho para Q=0

    const qbEl = document.getElementById('ff-qbar');
    qbEl.textContent = ffQ ^ 1;
    qbEl.style.color = (ffQ ^ 1) ? '#3fb950' : '#f85149';
    // Q-barra é sempre o inverso de Q

    const la = document.getElementById('ff-log-area');
    if (ffLog.length) {
        la.innerHTML = `<p class="section-title">Histórico de transições</p>`
            + ffLog.map(l => `<div class="ff-log">${l}</div>`).join('');
        // Exibe o histórico das transições
    }
}

function buildFFTable() {
    // Gera a tabela de transição de estados do flip-flop

    const ff  = FF_INFO[ffType];
    let html  = `<table><tr>`;

    if (ffType === 'SR') html += `<th>S</th><th>R</th><th>Q(t+1)</th>`;
    if (ffType === 'D')  html += `<th>D</th><th>Q(t+1)</th>`;
    if (ffType === 'JK') html += `<th>J</th><th>K</th><th>Q(t+1)</th>`;
    // Cabeçalho conforme o tipo de flip-flop

    html += `</tr>`;

    ff.transition.forEach(row => {
        html += `<tr>`;
        row.forEach((c, i) => {
            const isOut = i === row.length - 1;
            // Última coluna é a saída
            html += `<td class="${isOut && c==='1' ? 'out1' : isOut && c==='0' ? 'out0' : ''}">${c}</td>`;
        });
        html += `</tr>`;
    });

    html += `</table>`;
    document.getElementById('ff-table-area').innerHTML = html;
    // Insere a tabela no container HTML
}

function drawFFCircuit() {
    // Desenha o diagrama SVG do bloco do flip-flop

    const type = ffType, w = 500, h = 170;
    let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px">`;

    const bx = 150, by = 30, bw = 160, bh = 110;
    // Posição e dimensões do bloco

    svg += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}"
            rx="10" fill="#1c2d3f" stroke="#58a6ff" stroke-width="1.5"/>`;
    // Retângulo do flip-flop

    svg += `<text x="${bx+bw/2}" y="${by+26}" text-anchor="middle"
            font-size="14" font-weight="600" font-family="monospace" fill="#79c0ff">
            ${type}</text>`;
    // Nome do tipo

    svg += `<text x="${bx+bw/2}" y="${by+44}" text-anchor="middle"
            font-size="11" font-family="sans-serif" fill="#8b949e">
            Flip-Flop</text>`;
    // Subtítulo

    FF_INFO[type].inputs.forEach((inp, i) => {
        const iy = by + 65 + i * 28;
        // Posição vertical de cada entrada

        svg += `<line x1="60" y1="${iy}" x2="${bx}" y2="${iy}"
                stroke="#58a6ff" stroke-width="1.5"/>`;

        svg += `<circle cx="60" cy="${iy}" r="5"
                fill="${ffVals[inp] ? '#3fb950' : '#f85149'}"/>`;
        // Círculo verde (1) ou vermelho (0)

        svg += `<text x="30" y="${iy+5}" text-anchor="middle"
                font-size="12" font-family="monospace" fill="#8b949e">
                ${inp}</text>`;

        svg += `<text x="${bx+10}" y="${iy+5}"
                font-size="11" font-family="monospace" fill="#8b949e">
                ${inp}</text>`;
    });

    const qy  = by + 65;
    const qby = by + 93;

    svg += `<line x1="${bx+bw}" y1="${qy}" x2="${bx+bw+80}" y2="${qy}"
            stroke="${ffQ ? '#3fb950' : '#f85149'}" stroke-width="2"/>`;
    svg += `<text x="${bx+bw-8}" y="${qy-6}" font-size="11"
            font-family="monospace" fill="#8b949e" text-anchor="end">Q</text>`;
    svg += `<text x="${bx+bw+88}" y="${qy+5}" font-size="13"
            font-family="monospace" fill="#8b949e">${ffQ}</text>`;

    svg += `<line x1="${bx+bw}" y1="${qby}" x2="${bx+bw+80}" y2="${qby}"
            stroke="${(ffQ^1) ? '#3fb950' : '#f85149'}" stroke-width="2"/>`;
    svg += `<text x="${bx+bw-8}" y="${qby-6}" font-size="11"
            font-family="monospace" fill="#8b949e" text-anchor="end">Q̄</text>`;
    svg += `<text x="${bx+bw+88}" y="${qby+5}" font-size="13"
            font-family="monospace" fill="#8b949e">${ffQ^1}</text>`;

    const cky = by + bh;
    svg += `<line x1="${bx+bw/2}" y1="${cky}" x2="${bx+bw/2}" y2="${cky+28}"
            stroke="#8b949e" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    // Linha tracejada do clock

    svg += `<text x="${bx+bw/2}" y="${cky+42}" text-anchor="middle"
            font-size="11" font-family="sans-serif" fill="#8b949e">CLK ↑</text>`;

    svg += `</svg>`;
    document.getElementById('ff-circuit').innerHTML = svg;
    // Insere o SVG no container HTML
}

// =================================================================
// DIAGRAMA DE ESTADOS — bolhas com setas de transição
// =================================================================

function drawStatesDiagram() {
    // Gera o diagrama de estados com setas mostrando as transições

    const w = 500, h = 260;
    // Altura de 260 para acomodar os arcos acima das bolhas

    let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px">`;
    // Abre o SVG com viewport padrão

    const cx0 = 130, cx1 = 370, cy = 130, r = 44;
    // cy=130 deixa 86px acima para o arco e espaço abaixo para textos

    const ac = '#1f6feb', ic = '#1c2d3f', ab = '#58a6ff', ib = '#30363d';
    // Cores ativo/inativo

    // Bolha Q=0
    svg += `<circle cx="${cx0}" cy="${cy}" r="${r}"
            fill="${ffQ === 0 ? ac : ic}" stroke="${ffQ === 0 ? ab : ib}" stroke-width="2"/>`;
    svg += `<text x="${cx0}" y="${cy - 8}" text-anchor="middle"
            font-size="18" font-weight="700" font-family="monospace"
            fill="${ffQ === 0 ? '#fff' : '#8b949e'}">Q=0</text>`;
    svg += `<text x="${cx0}" y="${cy + 12}" text-anchor="middle"
            font-size="11" font-family="sans-serif"
            fill="${ffQ === 0 ? '#79c0ff' : '#555e68'}">Reset</text>`;

    // Bolha Q=1
    svg += `<circle cx="${cx1}" cy="${cy}" r="${r}"
            fill="${ffQ === 1 ? ac : ic}" stroke="${ffQ === 1 ? ab : ib}" stroke-width="2"/>`;
    svg += `<text x="${cx1}" y="${cy - 8}" text-anchor="middle"
            font-size="18" font-weight="700" font-family="monospace"
            fill="${ffQ === 1 ? '#fff' : '#8b949e'}">Q=1</text>`;
    svg += `<text x="${cx1}" y="${cy + 12}" text-anchor="middle"
            font-size="11" font-family="sans-serif"
            fill="${ffQ === 1 ? '#79c0ff' : '#555e68'}">Set</text>`;

    // Setas conforme o tipo de flip-flop
    if (ffType === 'SR') {
        svg += drawArrowSvg(cx0 + r, cy - 16, cx1 - r, cy - 16, 'S=1', '#3fb950');
        // Seta verde de Q=0 → Q=1: S=1 ativa o Set
        svg += drawArrowSvg(cx1 - r, cy + 16, cx0 + r, cy + 16, 'R=1', '#f85149');
        // Seta vermelha de Q=1 → Q=0: R=1 ativa o Reset
        svg += drawLoopArrow(cx0, cy, r, 'S=R=0', '#8b949e', 'left');
        // Loop acima de Q=0: mantém estado
        svg += drawLoopArrow(cx1, cy, r, 'S=R=0', '#8b949e', 'right');
        // Loop acima de Q=1: mantém estado

    } else if (ffType === 'D') {
        svg += drawArrowSvg(cx0 + r, cy - 16, cx1 - r, cy - 16, 'D=1', '#3fb950');
        svg += drawArrowSvg(cx1 - r, cy + 16, cx0 + r, cy + 16, 'D=0', '#f85149');
        svg += drawLoopArrow(cx0, cy, r, 'D=0', '#f85149', 'left');
        // Loop vermelho: D=0 mantém Q=0
        svg += drawLoopArrow(cx1, cy, r, 'D=1', '#3fb950', 'right');
        // Loop verde: D=1 mantém Q=1

    } else {
        svg += drawArrowSvg(cx0 + r, cy - 16, cx1 - r, cy - 16, 'J=1', '#3fb950');
        svg += drawArrowSvg(cx1 - r, cy + 16, cx0 + r, cy + 16, 'K=1', '#f85149');
        svg += drawLoopArrow(cx0, cy, r, 'J=K=0', '#8b949e', 'left');
        svg += drawLoopArrow(cx1, cy, r, 'J=K=0', '#8b949e', 'right');
        svg += drawToggleArrow(cx0, cx1, cy, r);
        // Seta bidirecional amarela do toggle J=K=1
    }

    svg += `<text x="${w / 2}" y="${h - 8}" text-anchor="middle"
            font-size="11" font-family="sans-serif" fill="#8b949e">
            Estado atual: Q = ${ffQ}</text>`;
    // Texto na base com espaço garantido

    svg += `</svg>`;
    document.getElementById('ff-states-diagram').innerHTML = svg;
    // Insere o SVG no container
}

function drawArrowSvg(x1, y1, x2, y2, label, color) {
    // Desenha uma seta reta com rótulo entre dois pontos

    const mx = (x1 + x2) / 2;
    // Centro horizontal da seta

    const my = (y1 + y2) / 2 - 10;
    // Posição do rótulo — levemente acima da linha

    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    // Comprimento da seta

    const ux = dx / len, uy = dy / len;
    // Vetor unitário de direção

    const ax = x2 - ux * 10, ay = y2 - uy * 10;
    // Base da ponta da seta

    const s = 7, px = -uy * s, py = ux * s;
    // Tamanho e vetor perpendicular para a ponta

    return `
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
            stroke="${color}" stroke-width="1.8"/>
        <polygon points="${x2},${y2} ${ax + px},${ay + py} ${ax - px},${ay - py}"
                fill="${color}"/>
        <text x="${mx}" y="${my}" text-anchor="middle"
            font-size="11" font-family="monospace" fill="${color}">${label}</text>
    `;
    // Linha + ponta triangular + rótulo
}

function drawLoopArrow(cx, cy, r, label, color, side) {
    // Desenha um arco de auto-transição acima da bolha
    // Fica sempre dentro do SVG independente do lado

    const startX = cx - r + 10;
    // Ponto de saída na borda esquerda superior da bolha

    const endX = cx + r - 10;
    // Ponto de chegada na borda direita superior da bolha

    const arcY = cy - r - 30;
    // Ponto de controle do arco — 30px acima da bolha

    const midX = cx;
    // Centro horizontal do arco

    return `
        <path d="M ${startX} ${cy - r + 5} Q ${midX} ${arcY} ${endX} ${cy - r + 5}"
            fill="none" stroke="${color}" stroke-width="1.5" stroke-dasharray="4 3"/>
        <!-- Arco tracejado passando por cima da bolha -->

        <polygon points="${endX},${cy-r+5} ${endX-7},${cy-r-3} ${endX-3},${cy-r+10}"
                fill="${color}"/>
        <!-- Ponta da seta no lado direito do arco -->

        <text x="${midX}" y="${arcY - 8}" text-anchor="middle"
            font-size="10" font-family="monospace" fill="${color}">${label}</text>
        <!-- Rótulo da condição posicionado acima do arco -->
    `;
}

function drawToggleArrow(cx0, cx1, cy, r) {
    // Desenha a seta bidirecional do toggle JK (J=K=1)
    // Passa por baixo das bolhas em amarelo

    const sX  = cx0 + r - 10;
    // Ponto de partida — borda direita de Q=0

    const eX  = cx1 - r + 10;
    // Ponto de chegada — borda esquerda de Q=1

    const cY  = cy + 65;
    // Ponto de controle da curva — abaixo das bolhas

    const mX  = (sX + eX) / 2;
    // Centro horizontal para o rótulo

    return `
        <path d="M ${sX} ${cy + r - 5} Q ${mX} ${cY} ${eX} ${cy + r - 5}"
            fill="none" stroke="#f0c040" stroke-width="1.8"/>
        <!-- Arco amarelo passando por baixo das bolhas -->

        <polygon points="${eX},${cy+r-5} ${eX-8},${cy+r-13} ${eX-4},${cy+r+4}"
                fill="#f0c040"/>
        <!-- Ponta direita da seta bidirecional -->

        <polygon points="${sX},${cy+r-5} ${sX+8},${cy+r-13} ${sX+4},${cy+r+4}"
                fill="#f0c040"/>
        <!-- Ponta esquerda da seta bidirecional -->

        <text x="${mX}" y="${cY + 16}" text-anchor="middle"
            font-size="11" font-family="monospace" fill="#f0c040">J=K=1 (toggle)</text>
        <!-- Rótulo do toggle em amarelo -->
    `;
}

// =================================================================
// TABELA INTERATIVA — ABA EDUCATIVA (com persistência de valores)
// =================================================================

function onInterGateChange() {
    // Chamada ao mudar a porta lógica no seletor da tabela interativa

    const gateId        = document.getElementById('inter-gate').value;
    // Obtém o id da nova porta selecionada

    const newGate       = GATES.find(g => g.id === gateId);
    // Encontra o objeto da nova porta

    const newInputCount = newGate.inputs;
    // Número de entradas da nova porta

    if (newInputCount !== lastInterInputCount) {
        interCustomVals = {};
        // Reseta os valores se o número de entradas mudou
    }

    lastInterInputCount = newInputCount;
    // Atualiza o contador para a próxima troca

    buildInterTable();
    // Reconstrói a tabela
}

function onInterVarsChange() {
    // Chamada ao mudar o número de variáveis — sempre reseta os valores

    interCustomVals = {};
    // Reseta todos os valores customizados

    buildInterTable();
    // Reconstrói a tabela do zero
}

function buildInterTable() {
    // Constrói a tabela verdade interativa da aba educativa
    // Os valores editados são preservados ao trocar de porta

    const gateId  = document.getElementById('inter-gate').value;
    // Porta selecionada no menu

    const numVars = parseInt(document.getElementById('inter-vars').value);
    // Número de variáveis selecionado

    const gate    = GATES.find(g => g.id === gateId);
    // Objeto da porta

    const vars    = numVars === 2 ? ['A', 'B'] : ['A', 'B', 'C'];
    // Nomes das variáveis conforme a quantidade

    const rows    = 1 << vars.length;
    // 2^n linhas

    const area = document.getElementById('inter-inputs-area');
    // Container da tabela

    let html = `
        <p class="edu-text" style="margin-bottom:12px">
            Clique em qualquer valor <strong class="highlight">0</strong> ou
            <strong class="highlight">1</strong> nas entradas para alterá-lo.
            A saída <strong>S</strong> recalcula automaticamente.
            Os valores são mantidos ao trocar de porta!
        </p>
    `;
    // Instrução para o usuário

    html += `<div style="overflow-x:auto"><table>`;
    html += `<tr>` + vars.map(v => `<th>${v}</th>`).join('') + `<th>S</th></tr>`;
    // Cabeçalho da tabela

    for (let i = 0; i < rows; i++) {
        // Itera sobre cada linha

        const defaultBits = vars.map((_, j) => (i >> (vars.length - 1 - j)) & 1);
        // Bits padrão desta linha

        const rowKey = `inter_row_${i}`;
        // Chave única desta linha

        if (interCustomVals[rowKey] === undefined) {
            interCustomVals[rowKey] = [...defaultBits];
            // Inicializa com os valores padrão se ainda não editados
        }

        const customBits = interCustomVals[rowKey];
        // Valores atuais desta linha

        const usedVars = gate.inputs === 1 ? ['A'] : vars.slice(0, gate.inputs);
        // Variáveis que a porta realmente usa

        const usedBits = usedVars.map((_, j) => customBits[j]);
        // Valores das variáveis usadas

        const out = gate.fn(...usedBits);
        // Calcula a saída

        html += `<tr>`;

        customBits.forEach((b, j) => {
            html += `
                <td class="inter-cell ${b === 1 ? 'inter-cell-one' : 'inter-cell-zero'}"
                    title="Clique para alternar entre 0 e 1"
                    onclick="toggleInterCell(${i}, ${j}, '${gateId}', ${numVars})">
                    ${b}
                </td>
            `;
            // Célula clicável: verde (1) ou vermelha (0)
        });

        html += `<td class="out${out}">${out}</td>`;
        // Célula da saída calculada automaticamente

        html += `</tr>`;
    }

    html += `</table></div>`;
    area.innerHTML = html;
    // Insere a tabela no container

    document.getElementById('inter-result').style.display = 'none';
    // Mantém a caixa de resultado separada oculta
}

function toggleInterCell(rowIndex, colIndex, gateId, numVars) {
    // Inverte o bit de uma célula e reconstrói a tabela

    const rowKey = `inter_row_${rowIndex}`;
    // Chave da linha clicada

    if (interCustomVals[rowKey] === undefined) return;
    // Segurança: sai se a linha não existir

    interCustomVals[rowKey][colIndex] ^= 1;
    // Inverte o bit da célula clicada

    buildInterTable();
    // Reconstrói a tabela preservando os demais valores
}

// =================================================================
// INICIALIZAÇÃO — executado automaticamente ao carregar a página
// =================================================================

showTab('educativo');
// garante que a aba educativa seja ativada ao carregar a página

buildGateGrid();
// Constrói a grade de cards das portas lógicas

buildInputs();
// Cria os botões de entrada iniciais para a porta AND

updateComb();
// Calcula e exibe o estado inicial completo da aba combinacional

selectFF('SR');
// Inicializa a aba sequencial com o flip-flop SR

buildInterTable();
// Inicializa a tabela interativa na aba educativa

document.getElementById('bool-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') evalExpr();
    // Permite calcular a expressão pressionando Enter
});