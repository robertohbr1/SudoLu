import { CellValue, RawNumericMatrix } from '../types/sudoku.types';

export type MutableMatrix = CellValue[][];

const BOARD_SIZE = 9;
const TOTAL_CELLS = BOARD_SIZE * BOARD_SIZE;
const ALL_DIGITS_MASK = 0x3fe; // Bits 1..9

const CELL_ROW = new Uint8Array(TOTAL_CELLS);
const CELL_COL = new Uint8Array(TOTAL_CELLS);
const CELL_BOX = new Uint8Array(TOTAL_CELLS);
const POPCOUNT_10BIT = new Uint8Array(1024);

for (let idx = 0; idx < TOTAL_CELLS; idx++) {
  const row = Math.floor(idx / BOARD_SIZE);
  const col = idx % BOARD_SIZE;
  CELL_ROW[idx] = row;
  CELL_COL[idx] = col;
  CELL_BOX[idx] = Math.floor(row / 3) * 3 + Math.floor(col / 3);
}

for (let mask = 1; mask < POPCOUNT_10BIT.length; mask++) {
  POPCOUNT_10BIT[mask] = POPCOUNT_10BIT[mask >> 1] + (mask & 1);
}

interface BitmaskSolverState {
  readonly cells: Uint8Array;
  readonly rowMasks: Int32Array;
  readonly colMasks: Int32Array;
  readonly boxMasks: Int32Array;
  readonly emptyCells: Uint8Array;
  emptyCount: number;
}

/**
 * Creates a deep copy of a 9x9 matrix.
 *
 * @example
 * ```ts
 * const copy = cloneNumericMatrix(grid);
 * ```
 */
export function cloneNumericMatrix(grid: RawNumericMatrix): MutableMatrix {
  return grid.map((row) => [...row]);
}

function createBitmaskState(grid: RawNumericMatrix): BitmaskSolverState | null {
  if (grid.length !== BOARD_SIZE) return null;

  const cells = new Uint8Array(TOTAL_CELLS);
  const rowMasks = new Int32Array(BOARD_SIZE);
  const colMasks = new Int32Array(BOARD_SIZE);
  const boxMasks = new Int32Array(BOARD_SIZE);
  const emptyCells = new Uint8Array(TOTAL_CELLS);
  let emptyCount = 0;

  for (let r = 0; r < BOARD_SIZE; r++) {
    const rowValues = grid[r];
    if (rowValues.length !== BOARD_SIZE) return null;

    for (let c = 0; c < BOARD_SIZE; c++) {
      const val = rowValues[c];
      if (!Number.isInteger(val) || val < 0 || val > 9) return null;

      const idx = r * BOARD_SIZE + c;
      if (val === 0) {
        emptyCells[emptyCount++] = idx;
        continue;
      }

      const box = CELL_BOX[idx];
      const bit = 1 << val;
      if ((rowMasks[r] & bit) !== 0 || (colMasks[c] & bit) !== 0 || (boxMasks[box] & bit) !== 0) {
        return null;
      }

      cells[idx] = val;
      rowMasks[r] |= bit;
      colMasks[c] |= bit;
      boxMasks[box] |= bit;
    }
  }

  return { cells, rowMasks, colMasks, boxMasks, emptyCells, emptyCount };
}

function toMatrix(cells: Uint8Array): MutableMatrix {
  const matrix: MutableMatrix = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    const row: CellValue[] = [];
    const offset = r * BOARD_SIZE;
    for (let c = 0; c < BOARD_SIZE; c++) {
      row.push(cells[offset + c] as CellValue);
    }
    matrix.push(row);
  }
  return matrix;
}

/**
 * Selects the index in `state.emptyCells[startPos..]` with the fewest legal candidates (MRV).
 * Returns -1 when any remaining empty cell has zero legal candidates.
 */
function selectMrvCellIndex(state: BitmaskSolverState, startPos: number): number {
  let bestIndex = -1;
  let minCount = 10;

  for (let i = startPos; i < state.emptyCount; i++) {
    const cellIdx = state.emptyCells[i];
    const used =
      state.rowMasks[CELL_ROW[cellIdx]] |
      state.colMasks[CELL_COL[cellIdx]] |
      state.boxMasks[CELL_BOX[cellIdx]];
    const mask = ALL_DIGITS_MASK & ~used;
    if (mask === 0) return -1;

    const count = POPCOUNT_10BIT[mask];
    if (count < minCount) {
      minCount = count;
      bestIndex = i;
      if (count === 1) break;
    }
  }

  return bestIndex;
}

function swapEmptyCells(emptyCells: Uint8Array, i: number, j: number): void {
  const tmp = emptyCells[i];
  emptyCells[i] = emptyCells[j];
  emptyCells[j] = tmp;
}

function solveFromPosition(state: BitmaskSolverState, pos: number): boolean {
  if (pos === state.emptyCount) return true;

  const bestIndex = selectMrvCellIndex(state, pos);
  if (bestIndex === -1) return false;

  swapEmptyCells(state.emptyCells, pos, bestIndex);

  const cellIdx = state.emptyCells[pos];
  const row = CELL_ROW[cellIdx];
  const col = CELL_COL[cellIdx];
  const box = CELL_BOX[cellIdx];
  let candidatesMask =
    ALL_DIGITS_MASK & ~(state.rowMasks[row] | state.colMasks[col] | state.boxMasks[box]);

  while (candidatesMask !== 0) {
    const bit = candidatesMask & -candidatesMask;
    candidatesMask ^= bit;
    const digit = 31 - Math.clz32(bit);

    state.cells[cellIdx] = digit;
    state.rowMasks[row] |= bit;
    state.colMasks[col] |= bit;
    state.boxMasks[box] |= bit;

    if (solveFromPosition(state, pos + 1)) return true;

    state.rowMasks[row] ^= bit;
    state.colMasks[col] ^= bit;
    state.boxMasks[box] ^= bit;
    state.cells[cellIdx] = 0;
  }

  swapEmptyCells(state.emptyCells, pos, bestIndex);
  return false;
}

function countFromPosition(
  state: BitmaskSolverState,
  pos: number,
  limit: number,
  counter: { total: number }
): void {
  if (counter.total >= limit) return;
  if (pos === state.emptyCount) {
    counter.total += 1;
    return;
  }

  const bestIndex = selectMrvCellIndex(state, pos);
  if (bestIndex === -1) return;

  swapEmptyCells(state.emptyCells, pos, bestIndex);

  const cellIdx = state.emptyCells[pos];
  const row = CELL_ROW[cellIdx];
  const col = CELL_COL[cellIdx];
  const box = CELL_BOX[cellIdx];
  let candidatesMask =
    ALL_DIGITS_MASK & ~(state.rowMasks[row] | state.colMasks[col] | state.boxMasks[box]);

  while (candidatesMask !== 0) {
    const bit = candidatesMask & -candidatesMask;
    candidatesMask ^= bit;

    state.rowMasks[row] |= bit;
    state.colMasks[col] |= bit;
    state.boxMasks[box] |= bit;

    countFromPosition(state, pos + 1, limit, counter);

    state.rowMasks[row] ^= bit;
    state.colMasks[col] ^= bit;
    state.boxMasks[box] ^= bit;

    if (counter.total >= limit) break;
  }

  swapEmptyCells(state.emptyCells, pos, bestIndex);
}

/**
 * Solves a Sudoku grid, returning the completed matrix or null if unsolvable.
 *
 * @example
 * ```ts
 * const solved = solveSudokuPuzzle(myPuzzle);
 * ```
 */
export function solveSudokuPuzzle(grid: RawNumericMatrix): RawNumericMatrix | null {
  const state = createBitmaskState(grid);
  if (!state) return null;
  if (!solveFromPosition(state, 0)) return null;
  return toMatrix(state.cells);
}

/**
 * Counts the number of solutions for a grid up to maxLimit.
 *
 * @example
 * ```ts
 * const count = countSudokuSolutions(grid, 2);
 * ```
 */
export function countSudokuSolutions(grid: RawNumericMatrix, maxLimit = 2): number {
  if (maxLimit <= 0) return 0;
  const state = createBitmaskState(grid);
  if (!state) return 0;
  const counter = { total: 0 };
  countFromPosition(state, 0, maxLimit, counter);
  return counter.total;
}
