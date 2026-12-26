import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Header } from './components/Header';
import { BoardSizeSelector } from './components/BoardSizeSelector';
import { DifficultySelector } from './components/DifficultySelector';
import { StatsBar } from './components/StatsBar';
import { SudokuBoard } from './components/SudokuBoard';
import { ActionToolbar } from './components/ActionToolbar';
import { NumberKeypad } from './components/NumberKeypad';
import { useGameSettings } from './state/useGameSettings';
import { useSudokuGame } from './state/useSudokuGame';
import { useKeyboardShortcuts } from './utils/keyboardShortcuts';
import { BoardSize, DifficultyLevel } from './types/sudoku.types';
import { hasUserEnteredDigits } from './engine/gameEngine';

const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const VictoryModal = lazy(() =>
  import('./components/VictoryModal').then((m) => ({ default: m.VictoryModal }))
);
const TutorialModal = lazy(() =>
  import('./components/tutorial/TutorialModal').then((m) => ({ default: m.TutorialModal }))
);
const DifficultyConfirmModal = lazy(() =>
  import('./components/DifficultyConfirmModal').then((m) => ({
    default: m.DifficultyConfirmModal,
  }))
);

interface PendingNewGameRequest {
  readonly difficulty: DifficultyLevel;
  readonly boardSize: BoardSize;
}

const CONTAINER_MAX_WIDTH_CLASSES: Record<BoardSize, string> = {
  9: 'max-w-2xl',
  12: 'max-w-3xl',
  16: 'max-w-4xl',
};

export const App: React.FC = () => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const [isVictoryDismissed, setIsVictoryDismissed] = useState(false);
  const [pendingNewGame, setPendingNewGame] = useState<PendingNewGameRequest | null>(null);
  const { settings, updateSetting, toggleSetting } = useGameSettings();
  const game = useSudokuGame(settings);

  useEffect(() => {
    if (!game.isWon) {
      setIsVictoryDismissed(false);
    }
  }, [game.isWon]);

  const isVictoryOpen = game.isWon && !isVictoryDismissed;
  const isAnyModalOpen =
    isSettingsOpen || isTutorialOpen || pendingNewGame !== null || isVictoryOpen;

  useKeyboardShortcuts({
    isDisabled: isAnyModalOpen,
    boardSize: game.boardSize,
    selectedCell: game.selectedCell,
    onSelectCell: (coord) => {
      if (settings.entryMode !== 'digit-first') {
        game.setSelectedCell(coord);
      }
    },
    onDigitInput: game.handleKeyboardDigitInput,
    onErase: game.handleErase,
    onTogglePencilMode: () => game.setIsPencilMode((prev) => !prev),
    onUndo: game.handleUndo,
    onRedo: game.handleRedo,
    onHint: game.handleHint,
  });

  const handleToggleEntryMode = () => {
    updateSetting(
      'entryMode',
      settings.entryMode === 'digit-first' ? 'cell-first' : 'digit-first'
    );
  };

  const handleRequestNewGame = (targetDifficulty: DifficultyLevel, targetBoardSize: BoardSize) => {
    const isGameInProgress = hasUserEnteredDigits(game.board) && !game.isWon;
    if (isGameInProgress) {
      setPendingNewGame({ difficulty: targetDifficulty, boardSize: targetBoardSize });
      return;
    }
    game.startNewGame(targetDifficulty, targetBoardSize);
  };

  const handleConfirmNewGame = () => {
    if (!pendingNewGame) return;
    const { difficulty, boardSize } = pendingNewGame;
    setPendingNewGame(null);
    game.startNewGame(difficulty, boardSize);
  };

  const handleCancelNewGame = () => {
    setPendingNewGame(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors">
      <div
        className={`w-full ${CONTAINER_MAX_WIDTH_CLASSES[game.boardSize]} mx-auto px-3 sm:px-6 py-2 sm:py-4 flex-1 flex flex-col justify-between`}
      >
        {/* Top Section */}
        <div className="space-y-3">
          <Header
            boardSize={game.boardSize}
            isDarkMode={settings.isDarkMode}
            onToggleDarkMode={() => toggleSetting('isDarkMode')}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenTutorial={() => setIsTutorialOpen(true)}
            onRestart={game.restartCurrentGame}
            onNewGame={() => handleRequestNewGame(game.difficulty, game.boardSize)}
          />

          <div className="flex flex-col sm:flex-row gap-2">
            <BoardSizeSelector
              currentSize={game.boardSize}
              onSelectSize={(size) => handleRequestNewGame(game.difficulty, size)}
            />
            <div className="flex-1">
              <DifficultySelector
                currentDifficulty={game.difficulty}
                onSelectDifficulty={(level) => handleRequestNewGame(level, game.boardSize)}
              />
            </div>
          </div>

          <StatsBar
            timerSeconds={game.timerSeconds}
            mistakesCount={game.mistakesCount}
            entryMode={settings.entryMode}
            showAutoCandidates={settings.showAutoCandidates}
            autoFillSingleCandidate={settings.autoFillSingleCandidate}
            onToggleEntryMode={handleToggleEntryMode}
            onToggleAutoFillSingleCandidate={() => toggleSetting('autoFillSingleCandidate')}
          />
        </div>

        {/* Board Section */}
        <main className="my-2 sm:my-4 flex items-center justify-center">
          <SudokuBoard
            board={game.board}
            selectedCell={game.selectedCell}
            selectedDigit={game.selectedDigit}
            settings={settings}
            onCellClick={game.handleCellClick}
            onCellContextMenu={game.handleCellContextMenu}
          />
        </main>

        {/* Controls Section */}
        <div className="space-y-3 pb-4">
          <ActionToolbar
            boardSize={game.boardSize}
            isPencilMode={game.isPencilMode}
            isEraserMode={game.isEraserMode}
            canUndo={game.canUndo}
            canRedo={game.canRedo}
            onTogglePencilMode={() => game.setIsPencilMode((prev) => !prev)}
            onUndo={game.handleUndo}
            onRedo={game.handleRedo}
            onErase={game.handleErase}
            onHint={game.handleHint}
            onFillCandidates={game.handleFillAllCandidates}
            onClearCandidates={game.handleClearAllCandidates}
          />

          <NumberKeypad
            board={game.board}
            selectedDigit={game.selectedDigit}
            entryMode={settings.entryMode}
            onSelectDigit={game.handleDigitInput}
            onDoubleClickDigit={game.handleAutoFillSingleCandidateDigit}
          />
        </div>
      </div>

      <Suspense fallback={null}>
        {isSettingsOpen && (
          <SettingsModal
            isOpen={isSettingsOpen}
            settings={settings}
            onUpdateSetting={updateSetting}
            onToggleSetting={toggleSetting}
            onClose={() => setIsSettingsOpen(false)}
          />
        )}

        {isVictoryOpen && (
          <VictoryModal
            isOpen={isVictoryOpen}
            boardSize={game.boardSize}
            difficulty={game.difficulty}
            timerSeconds={game.timerSeconds}
            mistakesCount={game.mistakesCount}
            onPlayAgain={() => game.startNewGame(game.difficulty, game.boardSize)}
            onClose={() => setIsVictoryDismissed(true)}
          />
        )}

        {isTutorialOpen && (
          <TutorialModal
            isOpen={isTutorialOpen}
            onClose={() => setIsTutorialOpen(false)}
          />
        )}

        {pendingNewGame !== null && (
          <DifficultyConfirmModal
            isOpen={pendingNewGame !== null}
            targetDifficulty={pendingNewGame.difficulty}
            targetBoardSize={pendingNewGame.boardSize}
            onConfirm={handleConfirmNewGame}
            onCancel={handleCancelNewGame}
          />
        )}
      </Suspense>
    </div>
  );
};
