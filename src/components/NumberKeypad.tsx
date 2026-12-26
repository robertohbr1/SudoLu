import React, { useCallback, useRef } from 'react';
import { BoardSize, SudokuBoardMatrix, SudokuDigit } from '../types/sudoku.types';
import { InputEntryMode } from '../types/settings.types';
import {
  formatSudokuDigit,
  getBoardConfig,
  resolveBoardSize,
} from '../engine/boardConfig';
import { evaluateRemainingDigits } from '../engine/gameEngine';

interface NumberKeypadProps {
  readonly board: SudokuBoardMatrix;
  readonly selectedDigit: SudokuDigit | null;
  readonly entryMode: InputEntryMode;
  readonly onSelectDigit: (digit: SudokuDigit) => void;
  readonly onDoubleClickDigit: (digit: SudokuDigit) => void;
}

const KEYPAD_MAX_WIDTH_CLASSES: Record<BoardSize, string> = {
  9: 'max-w-[500px]',
  12: 'max-w-[580px]',
  16: 'max-w-[680px]',
};

const KEYPAD_GRID_CLASSES: Record<BoardSize, string> = {
  9: 'grid-cols-9 gap-1 sm:gap-2',
  12: 'grid-cols-6 sm:grid-cols-12 gap-1 sm:gap-1.5',
  16: 'grid-cols-8 gap-1 sm:gap-1.5',
};

const KEYPAD_BUTTON_PADDING_CLASSES: Record<BoardSize, string> = {
  9: 'py-2 sm:py-3',
  12: 'py-1.5 sm:py-2.5',
  16: 'py-1.5 sm:py-2',
};

const KEYPAD_DIGIT_TEXT_CLASSES: Record<BoardSize, string> = {
  9: 'text-lg sm:text-2xl',
  12: 'text-base sm:text-xl',
  16: 'text-base sm:text-xl',
};

/** Double-click threshold in milliseconds. */
const DOUBLE_CLICK_DELAY_MS = 280;

/**
 * Renders the symbol selection keypad for 9×9, 12×12, and 16×16 boards.
 *
 * Single-click selects (or places) a symbol.
 * Double-click auto-fills every cell where that symbol is the sole candidate.
 */
export const NumberKeypad: React.FC<NumberKeypadProps> = ({
  board,
  selectedDigit,
  entryMode,
  onSelectDigit,
  onDoubleClickDigit,
}) => {
  const boardSize = resolveBoardSize(board.length);
  const config = getBoardConfig(boardSize);
  const digitStatuses = evaluateRemainingDigits(board);
  // Tracks last-click timestamp per digit to detect double-clicks manually
  // (using native onDoubleClick together with onClick causes onClick to fire twice).
  const lastClickTimeRef = useRef<Map<SudokuDigit, number>>(new Map());

  const handleDigitClick = useCallback(
    (digit: SudokuDigit) => {
      const now = Date.now();
      const last = lastClickTimeRef.current.get(digit) ?? 0;
      lastClickTimeRef.current.set(digit, now);

      if (now - last < DOUBLE_CLICK_DELAY_MS) {
        lastClickTimeRef.current.set(digit, 0);
        onDoubleClickDigit(digit);
        return;
      }

      onSelectDigit(digit);
    },
    [onSelectDigit, onDoubleClickDigit]
  );

  return (
    <div className={`w-full ${KEYPAD_MAX_WIDTH_CLASSES[boardSize]} mx-auto`}>
      <div className={`grid ${KEYPAD_GRID_CLASSES[boardSize]}`}>
        {config.digits.map((digit) => {
          const symbol = formatSudokuDigit(digit);
          const status = digitStatuses.get(digit) ?? { remaining: config.size, isCompleted: false };
          const isSelected = selectedDigit === digit;
          const isCompleted = status.isCompleted;

          return (
            <button
              key={digit}
              onClick={() => handleDigitClick(digit)}
              title={`Clique: selecionar ${symbol} | Duplo-clique: preencher células onde ${symbol} é o único candidato`}
              className={`relative flex flex-col items-center justify-center ${KEYPAD_BUTTON_PADDING_CLASSES[boardSize]} rounded-xl font-bold transition-all duration-150 shadow-sm border ${
                isSelected
                  ? 'bg-blue-600 border-blue-700 text-white ring-2 ring-blue-400 shadow-md scale-105'
                  : isCompleted
                  ? 'bg-slate-100 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-600'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-slate-700 hover:border-blue-300'
              }`}
            >
              <span className={`${KEYPAD_DIGIT_TEXT_CLASSES[boardSize]} leading-none`}>{symbol}</span>
              <span
                className={`text-[10px] mt-1 font-medium ${
                  isSelected
                    ? 'text-blue-100'
                    : isCompleted
                    ? 'text-slate-300 dark:text-slate-600'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {isCompleted ? '✓' : status.remaining}
              </span>
            </button>
          );
        })}
      </div>

      {entryMode === 'digit-first' && (
        <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-2">
          {selectedDigit
            ? `Símbolo ${formatSudokuDigit(selectedDigit)} selecionado — clique para preencher · botão direito para ligar/desligar nota · duplo-clique no símbolo para auto-preencher`
            : 'Clique em um símbolo para selecioná-lo · duplo-clique para preencher células onde ele é o único candidato'}
        </p>
      )}
    </div>
  );
};
