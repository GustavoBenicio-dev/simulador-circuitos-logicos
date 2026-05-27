# ⚡ Simulador de Circuitos Lógicos

## 🔗 Site
https://gustavobenicio-dev.github.io/simulador-circuitos-logicos/

Este é um projeto completo de um simulador interativo de circuitos lógicos combinacionais e sequenciais, desenvolvido para a disciplina de Matemática Computacional.

## 📌 Objetivo

O objetivo do projeto foi aplicar conceitos de álgebra booleana, portas lógicas e circuitos sequenciais em uma ferramenta educacional funcional, permitindo:

- Simular portas lógicas básicas e compostas (AND, OR, NOT, NAND, NOR, XOR, XNOR)
- Visualizar a expressão booleana correspondente
- Representar o circuito de comutação (chaves e lâmpada)
- Gerar automaticamente a tabela verdade
- Interagir com entradas e ver saídas em tempo real
- Explorar flip-flops (SR, D, JK) com clock manual e diagrama de estados

## 🛠 Tecnologias utilizadas

- HTML5
- CSS3
- JavaScript (Vanilla)

## 🎯 Funcionalidades

### Aba Portas Lógicas
- Seleção de qualquer porta lógica via cards
- Botões toggle para entradas (A, B, C)
- Exibição da saída com cores (verde = 1, vermelho = 0)
- Diagrama de chaveamento SVG (série, paralelo, XOR/XNOR)
- Símbolo IEEE do circuito
- Expressão booleana atualizada dinamicamente
- Tabela verdade completa com células clicáveis (edição direta)
- Passo a passo explicativo com mini tabela verdade e analogias

### Aba Expressão Booleana
- Campo para digitar expressões como `(A AND B) OR NOT C`
- Botões de atalho para operadores (AND, OR, NOT, XOR, NAND, NOR, parênteses)
- Normalização da expressão
- Geração automática das variáveis envolvidas
- Botões toggle para cada variável com atualização em tempo real
- Tabela verdade completa da expressão

### Aba Sequencial (Flip-Flops)
- Tipos: SR, D, JK
- Descrição didática de cada um
- Entradas clicáveis (S/R, D, J/K)
- Botão Clock (borda de subida) e Reset
- Histórico de transições
- Tabela de transição de estados
- Diagrama do bloco flip-flop (SVG)
- Diagrama de estados com bolhas e setas indicando transições

### Aba Conteúdo Educativo
- Explicações sobre o que são circuitos lógicos
- Tabela interativa para testar portas com 2 ou 3 variáveis (edição direta)
- Portas lógicas explicadas uma a uma (conceito, fórmula, mini tabela verdade)
- Propriedades da Álgebra Booleana (Identidade, Anulação, Idempotência, Complemento, De Morgan, Dupla negação)
- Circuitos sequenciais e flip-flops com tabelas de transição

### Aba Como Usar
- Guia passo a passo completo
- Dicas gerais de navegação
- Explicação dos conceitos de 0 e 1

## 🧠 Conceitos praticados

Durante o desenvolvimento foram utilizados conceitos como:

- Álgebra booleana e portas lógicas
- Tabelas verdade e combinações binárias
- Funções JavaScript (map, filter, reduce, new Function)
- Manipulação avançada do DOM
- Geração dinâmica de SVG (diagramas de chaveamento, circuitos IEEE, diagramas de estados)
- Expressões regulares para parser de expressões booleanas
- Eventos de clique e atualização em tempo real
- Máquinas de estados (flip-flops)
- Armazenamento temporário de estados (customRowVals, interCustomVals)

## 🚀 Como executar o projeto

1. Baixe ou clone o repositório
2. Abra o arquivo `index.html` no navegador (não é necessário servidor)
3. Ou acesse o link online: https://gustavobenicio-dev.github.io/simulador-circuitos-logicos/"# simulador-circuitos-logicos" 
