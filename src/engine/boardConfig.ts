import { BoardSize, SudokuDigit } from '../types/sudoku.types';

export interface BoardConfig {
  readonly size: BoardSize;
  readonly label: string;
  readonly boxRows: number;
  readonly boxCols: number;
  readonly boxGridRows: number;
  readonly boxGridCols: number;
  readonly totalCells: number;
  readonly digits: readonly SudokuDigit[];
  readonly candidateGridCols: number;
  readonly candidateGridRows: number;
}

export const DEFAULT_BOARD_SIZE: BoardSize = 9;

export const SUPPORTED_BOARD_SIZES: readonly BoardSize[] = [9, 12, 16];

const ALL_DIGITS: readonly SudokuDigit[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
];

const DIGIT_SYMBOLS: Record<SudokuDigit, string> = {
  1: '1',
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: 'A',
  11: 'B',
  12: 'C',
  13: 'D',
  14: 'E',
  15: 'F',
  16: 'G',
};

const SYMBOL_TO_DIGIT: ReadonlyMap<string, SudokuDigit> = new Map(
  ALL_DIGITS.map((digit) => [DIGIT_SYMBOLS[digit], digit])
);

const BOARD_CONFIGS: Record<BoardSize, BoardConfig> = {
  9: {
    size: 9,
    label: '9×9',
    boxRows: 3,
    boxCols: 3,
    boxGridRows: 3,
    boxGridCols: 3,
    totalCells: 81,
    digits: ALL_DIGITS.slice(0, 9),
    candidateGridCols: 3,
    candidateGridRows: 3,
  },
  12: {
    size: 12,
    label: '12×12',
    boxRows: 3,
    boxCols: 4,
    boxGridRows: 4,
    boxGridCols: 3,
    totalCells: 144,
    digits: ALL_DIGITS.slice(0, 12),
    candidateGridCols: 4,
    candidateGridRows: 3,
  },
  16: {
    size: 16,
    label: '16×16',
    boxRows: 4,
    boxCols: 4,
    boxGridRows: 4,
    boxGridCols: 4,
    totalCells: 256,
    digits: ALL_DIGITS.slice(0, 16),
    candidateGridCols: 4,
    candidateGridRows: 4,
  },
};

/**
 * Returns the geometry and display configuration for a supported board size.
 */
export function getBoardConfig(size: BoardSize): BoardConfig {
  return BOARD_CONFIGS[size];
}

/**
 * Returns the configuration matching a numeric dimension, or null if unsupported.
 */
export function tryGetBoardConfig(size: number): BoardConfig | null {
  if (size === 9 || size === 12 || size === 16) {
    return BOARD_CONFIGS[size];
  }
  return null;
}

/**
 * Validates and narrows a numeric dimension to a supported BoardSize.
 * Throws RangeError when the size is not 9, 12, or 16.
 */
export function resolveBoardSize(size: number): BoardSize {
  if (size === 9 || size === 12 || size === 16) {
    return size;
  }
  throw new RangeError(
    `Invalid board size: ${size}. Expected one of: ${SUPPORTED_BOARD_SIZES.join(', ')}.`
  );
}

/**
 * Converts a numeric Sudoku digit (1..16) to its single-character display symbol.
 * Values 1–9 map to '1'–'9' and 10–16 map to 'A'–'G'.
 */
export function formatSudokuDigit(digit: SudokuDigit): string {
  return DIGIT_SYMBOLS[digit];
}

/**
 * Parses a single keyboard key into a Sudoku digit valid for the given board size.
 * Accepts '1'–'9' for all sizes, 'A'–'C' for 12×12 and 16×16, and 'D'–'G' for 16×16 (case-insensitive).
 */
export function parseKeyboardSymbol(key: string, boardSize: BoardSize): SudokuDigit | null {
  if (key.length !== 1) return null;
  const digit = SYMBOL_TO_DIGIT.get(key.toUpperCase());
  if (digit === undefined || digit > boardSize) {
    return null;
  }
  return digit;
}
