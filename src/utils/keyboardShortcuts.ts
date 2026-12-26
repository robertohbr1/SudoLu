import { useEffect } from 'react';
import { BoardSize, CellCoordinate, SudokuDigit } from '../types/sudoku.types';
import { DEFAULT_BOARD_SIZE, parseKeyboardSymbol } from '../engine/boardConfig';

interface KeyboardBindings {
  readonly isDisabled?: boolean;
  readonly boardSize?: BoardSize;
  readonly selectedCell: CellCoordinate | null;
  readonly onSelectCell: (coord: CellCoordinate) => void;
  readonly onDigitInput: (digit: SudokuDigit) => void;
  readonly onErase: () => void;
  readonly onTogglePencilMode: () => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onHint: () => void;
}

/**
 * Computes the next cell coordinate after an arrow key press, clamped to board bounds.
 */
export function computeArrowNavigation(
  current: CellCoordinate | null,
  deltaRow: number,
  deltaCol: number,
  boardSize: BoardSize = DEFAULT_BOARD_SIZE
): CellCoordinate {
  if (!current) return { row: 0, col: 0 };
  const maxIndex = boardSize - 1;
  const nextRow = Math.min(maxIndex, Math.max(0, current.row + deltaRow));
  const nextCol = Math.min(maxIndex, Math.max(0, current.col + deltaCol));
  return { row: nextRow, col: nextCol };
}

export function useKeyboardShortcuts(bindings: KeyboardBindings) {
  useEffect(() => {
    const boardSize = bindings.boardSize ?? DEFAULT_BOARD_SIZE;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (bindings.isDisabled) return;

      // Ignore if user is inside an input field
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((event.target as HTMLElement)?.tagName)) {
        return;
      }

      // Undo / Redo
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) {
          bindings.onRedo();
        } else {
          bindings.onUndo();
        }
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        bindings.onRedo();
        return;
      }

      // Do not intercept modified browser/system shortcuts (e.g. Ctrl+A, Ctrl+C, Alt+F)
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      // Symbol keys (1–9, plus A–C for 12×12 and A–G for 16×16)
      const parsedDigit = parseKeyboardSymbol(event.key, boardSize);
      if (parsedDigit !== null) {
        event.preventDefault();
        bindings.onDigitInput(parsedDigit);
        return;
      }

      // Erase / Clear
      if (event.key === 'Backspace' || event.key === 'Delete' || event.key === '0') {
        event.preventDefault();
        bindings.onErase();
        return;
      }

      // Pencil mode toggle
      if (event.key.toLowerCase() === 'n' || event.key.toLowerCase() === 'p') {
        event.preventDefault();
        bindings.onTogglePencilMode();
        return;
      }

      // Hint
      if (event.key.toLowerCase() === 'h') {
        event.preventDefault();
        bindings.onHint();
        return;
      }

      // Arrow navigation
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        bindings.onSelectCell(computeArrowNavigation(bindings.selectedCell, -1, 0, boardSize));
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        bindings.onSelectCell(computeArrowNavigation(bindings.selectedCell, 1, 0, boardSize));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        bindings.onSelectCell(computeArrowNavigation(bindings.selectedCell, 0, -1, boardSize));
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        bindings.onSelectCell(computeArrowNavigation(bindings.selectedCell, 0, 1, boardSize));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [bindings]);
}
