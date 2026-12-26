import { BoardSize, CellValue, RawNumericMatrix, SudokuDigit } from '../types/sudoku.types';
import {
  BoardConfig,
  DEFAULT_BOARD_SIZE,
  getBoardConfig,
  resolveBoardSize,
} from './boardConfig';

/**
 * Checks whether a coordinate is within the board boundaries.
 */
export function validateCoordinateBounds(
  row: number,
  col: number,
  boardSize: BoardSize = DEFAULT_BOARD_SIZE
): void {
  const maxIndex = boardSize - 1;
  if (
    !Number.isInteger(row) ||
    !Number.isInteger(col) ||
    row < 0 ||
    row > maxIndex ||
    col < 0 ||
    col > maxIndex
  ) {
    throw new RangeError(
      `Invalid coordinate: row=${row}, col=${col}. Expected integers within [0, ${maxIndex}].`
    );
  }
}

function collectRowDigits(grid: RawNumericMatrix, row: number): Set<CellValue> {
  return new Set(grid[row].filter((num) => num !== 0));
}

function collectColDigits(grid: RawNumericMatrix, col: number, size: BoardSize): Set<CellValue> {
  const digits = new Set<CellValue>();
  for (let r = 0; r < size; r++) {
    const val = grid[r][col];
    if (val !== 0) digits.add(val);
  }
  return digits;
}

function collectBoxDigits(
  grid: RawNumericMatrix,
  row: number,
  col: number,
  config: BoardConfig
): Set<CellValue> {
  const { boxRows, boxCols } = config;
  const digits = new Set<CellValue>();
  const startRow = Math.floor(row / boxRows) * boxRows;
  const startCol = Math.floor(col / boxCols) * boxCols;

  for (let r = startRow; r < startRow + boxRows; r++) {
    for (let c = startCol; c < startCol + boxCols; c++) {
      const val = grid[r][c];
      if (val !== 0) digits.add(val);
    }
  }
  return digits;
}

/**
 * Computes all mathematically possible candidates for a single cell.
 */
export function computeCellCandidates(
  grid: RawNumericMatrix,
  row: number,
  col: number
): Set<SudokuDigit> {
  const config = getBoardConfig(resolveBoardSize(grid.length));
  validateCoordinateBounds(row, col, config.size);

  if (grid[row][col] !== 0) {
    return new Set<SudokuDigit>();
  }

  const occupied = new Set<CellValue>([
    ...collectRowDigits(grid, row),
    ...collectColDigits(grid, col, config.size),
    ...collectBoxDigits(grid, row, col, config),
  ]);

  const candidates = new Set<SudokuDigit>();
  for (const digit of config.digits) {
    if (!occupied.has(digit)) {
      candidates.add(digit);
    }
  }
  return candidates;
}

/**
 * Computes candidate sets for every cell on the board.
 */
export function computeAllBoardCandidates(
  grid: RawNumericMatrix
): ReadonlyMap<string, ReadonlySet<SudokuDigit>> {
  const { size } = getBoardConfig(resolveBoardSize(grid.length));
  const result = new Map<string, ReadonlySet<SudokuDigit>>();

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const key = `${r},${c}`;
      result.set(key, computeCellCandidates(grid, r, c));
    }
  }
  return result;
}
