# 🟦 SudoLu — Sudoku Inteligente para PC

<div align="center">

![SudoLu Banner](https://img.shields.io/badge/SudoLu-Sudoku%20para%20PC-2563eb?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCAyNCAyNCcgZmlsbD0nbm9uZScgc3Ryb2tlPScjZmZmJyBzdHJva2Utd2lkdGg9JzInPjxyZWN0IHdpZHRoPScxOCcgaGVpZ2h0PScxOCcgeD0nMycgeT0nMycgcng9JzInLz48cGF0aCBkPSdNMyA5aDE4TTMgMTVoMThNOSAzdjE4TTE1IDN2MTgnLz48L3N2Zz4=)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38BDF8?style=flat-square&logo=tailwindcss)
![Vitest](https://img.shields.io/badge/Vitest-71%20testes-6E9F18?style=flat-square&logo=vitest)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

**Uma experiência de Sudoku completa para PC — com geração de puzzles, candidatos automáticos, anotações manuais, atalhos de teclado, tema escuro e muito mais.**

[▶ Demo Local](#-como-rodar-localmente) · [Funcionalidades](#-funcionalidades) · [Atalhos de Teclado](#%EF%B8%8F-atalhos-de-teclado-para-pc) · [Arquitetura](#-arquitetura)

</div>

---

## ✨ Funcionalidades

### 🎯 Formatos de Tabuleiro e Dificuldade
- **3 formatos de tabuleiro**:
  - **9×9** (blocos 3×3, símbolos `1–9`): Fácil (38–42 dicas), Médio (32–36), Difícil (27–31) e Especialista (23–26).
  - **12×12** (blocos 3×4, símbolos `1–9` e `A–C`): Fácil (78–86 dicas), Médio (66–74), Difícil (56–64) e Especialista (48–55).
  - **16×16** (blocos 4×4, símbolos `1–9` e `A–G`): Fácil (152–164 dicas), Médio (132–144), Difícil (116–128) e Especialista (102–114).
- Gerador algorítmico com **resolvedor bitmask + heurística MRV + *hidden singles*** que garante **solução única** para cada puzzle.
- **Validação e Proteção de Partida**: Se o desafio já estiver iniciado (com números ou anotações informados pelo jogador) e não estiver totalmente resolvido, o sistema solicita confirmação antes de trocar de formato, nível de dificuldade ou iniciar um novo jogo para prevenir a perda acidental da partida atual.

### 🎓 Aprenda a Jogar (Tutorial Interativo com Animações)
O SudoLu conta com um assistente visual completo para ensinar as regras e estratégias do jogo:
- **Regras Fundamentais Animadas**: Demonstração visual interativa das regras de Linhas, Colunas e Blocos 3×3.
- **Estratégia de Varredura por Dígito (1 ao 9)**: Simulação animada do método de varredura cruzada (*cross-hatching*), onde um número (do 1 ao 9) emite feixes pelas linhas e colunas bloqueando opções até sobrar apenas uma célula em um bloco 3×3. Ao resolver, o ciclo avança de 1 a 9 ou permite selecionar qualquer dígito diretamente.
- **Técnica das Anotações (Modo Lápis)**: Demonstração de eliminação de candidatos quando a varredura visual direta não é suficiente. Mostra em tempo real como o preenchimento de uma casa vizinha elimina notas até revelar um candidato único (*naked single*).
- **Dicas e Atalhos Práticos**: Guia de uso com o Modo Dígito Primeiro, Duplo-Clique para auto-preenchimento, Auto-Notas e atalhos de teclado.

### 🔢 Números Possíveis (Candidatos / Anotações)
| Modo | Descrição |
|------|-----------|
| **Auto-Candidatos** | Exibe em tempo real todos os números matematicamente válidos em cada célula vazia |
| **Anotações Manuais (Lápis)** | Adicione ou remova candidatos individualmente com o Modo Lápis |
| **Auto-Notas** | Preenche automaticamente todas as células vazias com seus candidatos válidos em um clique (totalmente reversível via Desfazer) |
| **Botão Direito (Atalho de Nota)** | Clique com o botão direito em qualquer célula vazia para ligar/desligar a anotação do número selecionado sem precisar ativar o modo Lápis (com suporte a Desfazer/Refazer e cascata) |
| **Alto Contraste e Legibilidade** | Tipografia encorpada e cores calibradas para visualização cristalina no fundo branco e modo escuro, mantendo as anotações visíveis mesmo com filtro ativo |
| **Destaque Dinâmico de Candidatos** | Ao selecionar um número no teclado ou tabuleiro, ele e suas ocorrências nas auto-notas recebem badges circulares azuis destacados |
| **Destaque Visual de Nota Única** | Células com apenas 1 candidato restante recebem um destaque verde esmeralda de alto contraste para localização visual instantânea |
| **Duplo-Clique no Dígito** | Preenche todas as células onde aquele número é o **único candidato possível** (automático ou manual) |
| **Auto-Preenchimento em Cascata** | Resolução automática e em cadeia quando resta apenas uma anotação visível (*naked single*), registrada atomicamente junto à jogada para permitir desfazer (`Ctrl+Z`) com perfeição |

### 🖱️ Modos de Entrada
| Modo | Comportamento |
|------|---------------|
| **Dígito Primeiro** *(padrão)* | Selecione um símbolo (`1–9`, `A–C` no 12×12 e `A–G` no 16×16) → clique nas células para preencher rapidamente em série, ou use o botão direito do mouse para ligar/desligar a nota daquele símbolo sem ativar o Lápis |
| **Célula Primeiro** | Selecione uma célula → insira o símbolo pelo teclado ou keypad |

### ⌨️ Atalhos de Teclado para PC
| Tecla | Ação |
|-------|------|
| `1`–`9` (e `A`–`C` no 12×12, `A`–`G` no 16×16) / Numpad | Selecionar ou inserir símbolo |
| `Backspace` / `Delete` / `0` | Apagar célula/anotações ou alternar modo Borracha |
| `↑` `↓` `←` `→` | Navegar entre células (no modo Célula Primeiro) |
| `N` ou `P` | Alternar modo Lápis (anotações) |
| `Ctrl+Z` | Desfazer jogada (inclui cascatas e operações em lote) |
| `Ctrl+Y` / `Ctrl+Shift+Z` | Refazer jogada |
| `H` | Dica inteligente |
| `Esc` | Fechar janelas modais |

### 🛠️ Configurações Personalizáveis
- ✅ Exibição automática de candidatos (auto-candidatos)
- ✅ Permissão para edição manual de candidatos (anotações)
- ✅ Auto-preenchimento em cascata de notas únicas (naked singles)
- ✅ Remoção automática de candidatos ao preencher uma célula
- ✅ Destaque de dígitos iguais no tabuleiro e nas auto-notas
- ✅ Destaque de linha, coluna e bloco da célula selecionada
- ✅ Destaque visual de conflitos e erros
- ✅ Modo Claro / Escuro (persistido)
- ✅ Preferências salvas no `localStorage`

### 🏆 Outros Recursos
- Cronômetro e contador de erros (com detecção de conflitos em tempo real)
- Desfazer / Refazer com suporte atômico a **operações em lote e cascatas** (`moveComposer`)
- **Dica Inteligente**: revela o valor da célula selecionada ou corrige erros / preenche células vazias automaticamente
- **Apagar Abrangente**: remove dígitos e anotações manuais, além de modo Borracha visual ativo para apagar células clicando nelas
- Modal de vitória com animação de confete (`canvas-confetti`) e opção de inspecionar o tabuleiro concluído
- Interface totalmente responsiva

---

## 🗂️ Arquitetura

```
src/
├── types/
│   ├── sudoku.types.ts            # Tipos do domínio (CellModel, GameMoveRecord, etc.)
│   ├── settings.types.ts          # Configurações e preferências do jogador
│   └── tutorial.types.ts          # Tipos e estruturas do tutorial interativo
├── engine/
│   ├── autoFillEngine.ts          # Motor de preenchimento em cascata de candidatos únicos
│   ├── boardConfig.ts             # Geometria, símbolos (1–9, A–G) e validação dos formatos 9×9, 12×12 e 16×16
│   ├── boardGenerator.ts          # Gerador de puzzles por formato e dificuldade
│   ├── boardSolver.ts             # Resolvedor bitmask + MRV + hidden singles e validação de conflitos
│   ├── candidateEvaluator.ts      # Cálculo de candidatos válidos por célula
│   ├── gameEngine.ts              # Lógica do jogo (movimentos, apagar, dicas, validações)
│   ├── moveComposer.ts            # Composição atômica de jogadas + cascatas para Undo/Redo
│   └── validator.ts               # Detecção de conflitos e condição de vitória
├── state/
│   ├── useSudokuGame.ts           # Hook principal de estado do jogo
│   └── useGameSettings.ts         # Hook de preferências com persistência
├── components/
│   ├── BoardSizeSelector.tsx      # Seletor de formato do tabuleiro (9×9, 12×12, 16×16)
│   ├── SudokuBoard.tsx            # Grades 9×9, 12×12 e 16×16 com blocos 3×3, 3×4 e 4×4
│   ├── SudokuCell.tsx             # Célula individual com mini-grade e destaque de candidatos
│   ├── NumberKeypad.tsx           # Teclado adaptativo 1–9 / A–C / A–G com status e duplo-clique
│   ├── ActionToolbar.tsx          # Barra de ações (desfazer, borracha, lápis, dica, etc.)
│   ├── DifficultySelector.tsx     # Seletor de dificuldade
│   ├── DifficultyConfirmModal.tsx # Modal de confirmação ao trocar de desafio ou formato em andamento
│   ├── StatsBar.tsx               # Cronômetro, erros, modo de entrada
│   ├── SettingsModal.tsx          # Modal de configurações
│   ├── VictoryModal.tsx           # Modal de vitória com confete
│   ├── Header.tsx                 # Cabeçalho com ações globais e botão de tutorial
│   └── tutorial/                  # Módulo de tutorial interativo com animações
│       ├── TutorialModal.tsx
│       ├── TutorialRulesView.tsx
│       ├── TutorialCrossHatchView.tsx
│       ├── TutorialNotesView.tsx
│       └── TutorialTipsView.tsx
├── utils/
│   ├── keyboardShortcuts.ts       # Hook de atalhos de teclado para PC
│   └── tutorialHelpers.ts         # Lógica pura de navegação e demonstração do tutorial
├── App.tsx
└── main.tsx
desktop/
├── SudoLu.Desktop.csproj          # Projeto WinForms + WebView2 (.NET 10)
├── Program.cs                     # Ponto de entrada com controle de instância única
├── MainForm.cs                    # Janela nativa, host virtual (sudolu.local) e isolamento de navegação
└── WindowThemeHelper.cs           # Barra de título e cor de fundo inicial sincronizadas com o tema
tests/
├── autoFillEngine.test.ts
├── boardConfig.test.ts
├── boardGenerator.test.ts
├── boardSolver.test.ts
├── candidateEvaluator.test.ts
├── difficultyConfirmModal.test.ts
├── gameEngine.test.ts
├── moveComposer.test.ts
├── sudokuCellHighlight.test.ts
├── tutorialHelpers.test.ts
└── validator.test.ts
iniciar-sudolu.bat                 # Inicializador rápido para Windows (executa release\SudoLu.exe sem abrir browser)
create-shortcut.ps1                # Script de criação do atalho na Área de Trabalho apontando para SudoLu.exe
sudolu.ico                         # Ícone do aplicativo para Windows
```

---

## 🚀 Como Rodar Localmente

### Pré-requisitos
- **Node.js** ≥ 18 e **npm** ≥ 9
- **Windows 10/11** com **Microsoft Edge WebView2 Runtime** (já incluso no Windows 11 e atualizado via Edge no Windows 10)
- **.NET 10 Desktop Runtime** (para executar `release\SudoLu.exe`) e **.NET 10 SDK** (apenas para compilar o executável desktop)

### Aplicativo Desktop Nativo no Windows (Recomendado)

```bash
# Clonar o repositório
git clone https://github.com/robertohbr1/SudoLu.git
cd SudoLu

# Instalar dependências
npm install

# Gerar build de produção (web + desktop em release\SudoLu.exe)
npm run build:desktop

# Criar atalho na Área de Trabalho apontando diretamente para release\SudoLu.exe
powershell -ExecutionPolicy Bypass -File .\create-shortcut.ps1
```

Depois disso, abra o jogo instantaneamente pelo atalho **SudoLu** na Área de Trabalho, executando `release\SudoLu.exe` ou rodando [`iniciar-sudolu.bat`](iniciar-sudolu.bat) (que compila automaticamente caso `release\SudoLu.exe` ainda não exista).

### Modo Desenvolvimento Web

```bash
# Iniciar o servidor de desenvolvimento Vite
npm run dev
# Acesse: http://localhost:5173
```

### Outros Comandos

```bash
# Executar todos os testes unitários
npm test

# Gerar apenas o build web de produção (dist/)
npm run build

# Gerar o aplicativo desktop completo (dist/ + release/SudoLu.exe)
npm run build:desktop

# Pré-visualizar o build web de produção
npm run preview
```

---

## 🧪 Testes

O projeto conta com **71 testes unitários** automatizados com Vitest:

```
✓ tests/gameEngine.test.ts             (17 testes)
✓ tests/boardSolver.test.ts            (10 testes)
✓ tests/moveComposer.test.ts           (7 testes)
✓ tests/autoFillEngine.test.ts         (6 testes)
✓ tests/boardConfig.test.ts            (5 testes)
✓ tests/candidateEvaluator.test.ts     (5 testes)
✓ tests/sudokuCellHighlight.test.ts    (5 testes)
✓ tests/tutorialHelpers.test.ts        (5 testes)
✓ tests/validator.test.ts              (5 testes)
✓ tests/boardGenerator.test.ts         (3 testes)
✓ tests/difficultyConfirmModal.test.ts (3 testes)

Test Files  11 passed (11)
     Tests  71 passed (71)
```

---

## 🛠️ Stack de Tecnologia

| Tecnologia | Uso |
|------------|-----|
| [React 19](https://react.dev) | Interface do usuário |
| [TypeScript 5.7](https://www.typescriptlang.org) | Tipagem estática estrita |
| [Vite 6](https://vite.dev) | Build tool e dev server |
| [Tailwind CSS 3](https://tailwindcss.com) | Estilização utilitária |
| [Lucide React](https://lucide.dev) | Ícones |
| [canvas-confetti](https://github.com/catdad/canvas-confetti) | Animação de vitória |
| [.NET 10 + WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) | Host desktop nativo para Windows (`SudoLu.exe`) |
| [Vitest](https://vitest.dev) | Testes unitários |

---

## 📄 Licença

Distribuído sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

<div align="center">
  Desenvolvido com ❤️ por <a href="https://github.com/robertohbr1">robertohbr1</a>
</div>
