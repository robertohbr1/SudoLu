import { BoardSize, CellValue, RawNumericMatrix } from '../types/sudoku.types';
import { tryGetBoardConfig } from './boardConfig';

export type MutableMatrix = CellValue[][];

export interface BudgetedSolutionCount {
  readonly count: number;
  readonly exhausted: boolean;
}

interface SolverGeometry {
  readonly size: BoardSize;
  readonly totalCells: number;
  readonly boxRows: number;
  readonly boxCols: number;
  readonly boxGridCols: number;
  readonly allDigitsMask: number;
  readonly cellRow: Uint8Array;
  readonly cellCol: Uint8Array;
  readonly cellBox: Uint8Array;
  readonly rowCells: readonly Uint16Array[];
  readonly colCells: readonly Uint16Array[];
  readonly boxCells: readonly Uint16Array[];
}

interface BitmaskSolverState {
  readonly geometry: SolverGeometry;
  readonly cells: Uint8Array;
  readonly rowMasks: Int32Array;
  readonly colMasks: Int32Array;
  readonly boxMasks: Int32Array;
  readonly emptyCells: Uint16Array;
  readonly emptyCount: number;
  forcedCellIdx: number;
  forcedBit: number;
}

interface CountSearchState {
  total: number;
  steps: number;
  readonly maxSteps: number;
  exhausted: boolean;
}

const POPCOUNT_8BIT = new Uint8Array(256);
for (let mask = 1; mask < POPCOUNT_8BIT.length; mask++) {
  POPCOUNT_8BIT[mask] = POPCOUNT_8BIT[mask >> 1] + (mask & 1);
}

const GEOMETRY_CACHE = new Map<BoardSize, SolverGeometry>();

function popcount16(mask: number): number {
  const shifted = mask >>> 1;
  return POPCOUNT_8BIT[shifted & 0xff] + POPCOUNT_8BIT[(shifted >>> 8) & 0xff];
}

function getSolverGeometry(size: BoardSize): SolverGeometry {
  const cached = GEOMETRY_CACHE.get(size);
  if (cached) return cached;

  const config = tryGetBoardConfig(size);
  if (!config) {
    throw new RangeError(`Unsupported solver board size: ${size}.`);
  }

  const { totalCells, boxRows, boxCols, boxGridCols } = config;
  const allDigitsMask = ((1 << size) - 1) << 1;
  const cellRow = new Uint8Array(totalCells);
  const cellCol = new Uint8Array(totalCells);
  const cellBox = new Uint8Array(totalCells);
  const rowCells = Array.from({ length: size }, () => new Uint16Array(size));
  const colCells = Array.from({ length: size }, () => new Uint16Array(size));
  const boxCells = Array.from({ length: size }, () => new Uint16Array(size));
  const boxFillCounts = new Uint8Array(size);

  for (let idx = 0; idx < totalCells; idx++) {
    const row = Math.floor(idx / size);
    const col = idx % size;
    const box = Math.floor(row / boxRows) * boxGridCols + Math.floor(col / boxCols);

    cellRow[idx] = row;
    cellCol[idx] = col;
    cellBox[idx] = box;

    rowCells[row][col] = idx;
    colCells[col][row] = idx;
    boxCells[box][boxFillCounts[box]++] = idx;
  }

  const geometry: SolverGeometry = {
    size,
    totalCells,
    boxRows,
    boxCols,
    boxGridCols,
    allDigitsMask,
    cellRow,
    cellCol,
    cellBox,
    rowCells,
    colCells,
    boxCells,
  };
  GEOMETRY_CACHE.set(size, geometry);
  return geometry;
}

/**
 * Creates a deep copy of a numeric Sudoku matrix.
 */
export function cloneNumericMatrix(grid: RawNumericMatrix): MutableMatrix {
  return grid.map((row) => [...row]);
}

function createBitmaskState(grid: RawNumericMatrix): BitmaskSolverState | null {
  const config = tryGetBoardConfig(grid.length);
  if (!config) return null;

  const geometry = getSolverGeometry(config.size);
  const { size, totalCells, cellBox } = geometry;

  const cells = new Uint8Array(totalCells);
  const rowMasks = new Int32Array(size);
  const colMasks = new Int32Array(size);
  const boxMasks = new Int32Array(size);
  const emptyCells = new Uint16Array(totalCells);
  let emptyCount = 0;

  for (let r = 0; r < size; r++) {
    const rowValues = grid[r];
    if (rowValues.length !== size) return null;

    for (let c = 0; c < size; c++) {
      const val = rowValues[c];
      if (!Number.isInteger(val) || val < 0 || val > size) return null;

      const idx = r * size + c;
      if (val === 0) {
        emptyCells[emptyCount++] = idx;
        continue;
      }

      const box = cellBox[idx];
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

  return {
    geometry,
    cells,
    rowMasks,
    colMasks,
    boxMasks,
    emptyCells,
    emptyCount,
    forcedCellIdx: -1,
    forcedBit: 0,
  };
}

function toMatrix(cells: Uint8Array, size: BoardSize): MutableMatrix {
  const matrix: MutableMatrix = [];
  for (let r = 0; r < size; r++) {
    const row: CellValue[] = [];
    const offset = r * size;
    for (let c = 0; c < size; c++) {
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
  const { allDigitsMask, cellRow, cellCol, cellBox, size } = state.geometry;
  let bestIndex = -1;
  let minCount = size + 1;

  for (let i = startPos; i < state.emptyCount; i++) {
    const cellIdx = state.emptyCells[i];
    const used =
      state.rowMasks[cellRow[cellIdx]] |
      state.colMasks[cellCol[cellIdx]] |
      state.boxMasks[cellBox[cellIdx]];
    const mask = allDigitsMask & ~used;
    if (mask === 0) return -1;

    const count = popcount16(mask);
    if (count < minCount) {
      minCount = count;
      bestIndex = i;
      if (count === 1) break;
    }
  }

  return bestIndex;
}

/**
 * Scans a group of units for dead ends or hidden singles without allocating.
 * Returns -1 on dead end, 1 when a hidden single was stored in `state`, or 0 otherwise.
 */
function scanUnitsForHiddenSingle(
  state: BitmaskSolverState,
  units: readonly Uint16Array[],
  unitMasks: Int32Array
): -1 | 0 | 1 {
  const { allDigitsMask, cellRow, cellCol, cellBox, size } = state.geometry;

  for (let u = 0; u < size; u++) {
    const missing = allDigitsMask & ~unitMasks[u];
    if (missing === 0) continue;

    const unitCells = units[u];
    let once = 0;
    let twice = 0;

    for (let k = 0; k < size; k++) {
      const idx = unitCells[k];
      if (state.cells[idx] !== 0) continue;

      const used =
        state.rowMasks[cellRow[idx]] |
        state.colMasks[cellCol[idx]] |
        state.boxMasks[cellBox[idx]];
      const mask = allDigitsMask & ~used;
      if (mask === 0) return -1;

      twice |= once & mask;
      once |= mask;
    }

    if ((missing & ~once) !== 0) return -1;

    const hidden = missing & once & ~twice;
    if (hidden !== 0) {
      const bit = hidden & -hidden;
      for (let k = 0; k < size; k++) {
        const idx = unitCells[k];
        if (state.cells[idx] !== 0) continue;

        const used =
          state.rowMasks[cellRow[idx]] |
          state.colMasks[cellCol[idx]] |
          state.boxMasks[cellBox[idx]];
        if ((allDigitsMask & ~used & bit) !== 0) {
          state.forcedCellIdx = idx;
          state.forcedBit = bit;
          return 1;
        }
      }
    }
  }

  return 0;
}

function findUnitHiddenSingle(state: BitmaskSolverState): -1 | 0 | 1 {
  const { rowCells, colCells, boxCells } = state.geometry;
  const rowStatus = scanUnitsForHiddenSingle(state, rowCells, state.rowMasks);
  if (rowStatus !== 0) return rowStatus;
  const colStatus = scanUnitsForHiddenSingle(state, colCells, state.colMasks);
  if (colStatus !== 0) return colStatus;
  return scanUnitsForHiddenSingle(state, boxCells, state.boxMasks);
}

function findEmptyPosition(emptyCells: Uint16Array, startPos: number, emptyCount: number, cellIdx: number): number {
  for (let i = startPos; i < emptyCount; i++) {
    if (emptyCells[i] === cellIdx) return i;
  }
  return -1;
}

function swapEmptyCells(emptyCells: Uint16Array, i: number, j: number): void {
  const tmp = emptyCells[i];
  emptyCells[i] = emptyCells[j];
  emptyCells[j] = tmp;
}

function solveFromPosition(state: BitmaskSolverState, pos: number): boolean {
  if (pos === state.emptyCount) return true;

  const { allDigitsMask, cellRow, cellCol, cellBox } = state.geometry;
  const mrvIndex = selectMrvCellIndex(state, pos);
  if (mrvIndex === -1) return false;

  const mrvCellIdx = state.emptyCells[mrvIndex];
  const mrvMask =
    allDigitsMask &
    ~(
      state.rowMasks[cellRow[mrvCellIdx]] |
      state.colMasks[cellCol[mrvCellIdx]] |
      state.boxMasks[cellBox[mrvCellIdx]]
    );

  let chosenIndex = mrvIndex;
  let candidatesMask = mrvMask;

  if (popcount16(mrvMask) >= 2) {
    const unitStatus = findUnitHiddenSingle(state);
    if (unitStatus === -1) return false;
    if (unitStatus === 1) {
      chosenIndex = findEmptyPosition(state.emptyCells, pos, state.emptyCount, state.forcedCellIdx);
      candidatesMask = state.forcedBit;
    }
  }

  swapEmptyCells(state.emptyCells, pos, chosenIndex);

  const cellIdx = state.emptyCells[pos];
  const row = cellRow[cellIdx];
  const col = cellCol[cellIdx];
  const box = cellBox[cellIdx];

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

  swapEmptyCells(state.emptyCells, pos, chosenIndex);
  return false;
}

function countFromPosition(
  state: BitmaskSolverState,
  pos: number,
  limit: number,
  counter: CountSearchState
): void {
  if (counter.total >= limit || counter.exhausted) return;
  counter.steps += 1;
  if (counter.steps > counter.maxSteps) {
    counter.exhausted = true;
    return;
  }

  if (pos === state.emptyCount) {
    counter.total += 1;
    return;
  }

  const { allDigitsMask, cellRow, cellCol, cellBox } = state.geometry;
  const mrvIndex = selectMrvCellIndex(state, pos);
  if (mrvIndex === -1) return;

  const mrvCellIdx = state.emptyCells[mrvIndex];
  const mrvMask =
    allDigitsMask &
    ~(
      state.rowMasks[cellRow[mrvCellIdx]] |
      state.colMasks[cellCol[mrvCellIdx]] |
      state.boxMasks[cellBox[mrvCellIdx]]
    );

  let chosenIndex = mrvIndex;
  let candidatesMask = mrvMask;

  if (popcount16(mrvMask) >= 2) {
    const unitStatus = findUnitHiddenSingle(state);
    if (unitStatus === -1) return;
    if (unitStatus === 1) {
      chosenIndex = findEmptyPosition(state.emptyCells, pos, state.emptyCount, state.forcedCellIdx);
      candidatesMask = state.forcedBit;
    }
  }

  swapEmptyCells(state.emptyCells, pos, chosenIndex);

  const cellIdx = state.emptyCells[pos];
  const row = cellRow[cellIdx];
  const col = cellCol[cellIdx];
  const box = cellBox[cellIdx];

  while (candidatesMask !== 0) {
    const bit = candidatesMask & -candidatesMask;
    candidatesMask ^= bit;
    const digit = 31 - Math.clz32(bit);

    // Keep `cells` updated so hidden-single unit scanning accurately skips filled cells.
    state.cells[cellIdx] = digit;
    state.rowMasks[row] |= bit;
    state.colMasks[col] |= bit;
    state.boxMasks[box] |= bit;

    countFromPosition(state, pos + 1, limit, counter);

    state.rowMasks[row] ^= bit;
    state.colMasks[col] ^= bit;
    state.boxMasks[box] ^= bit;
    state.cells[cellIdx] = 0;

    if (counter.total >= limit || counter.exhausted) break;
  }

  swapEmptyCells(state.emptyCells, pos, chosenIndex);
}

/**
 * Solves a 9×9, 12×12, or 16×16 Sudoku grid, returning the completed matrix or null if unsolvable.
 */
export function solveSudokuPuzzle(grid: RawNumericMatrix): RawNumericMatrix | null {
  const state = createBitmaskState(grid);
  if (!state) return null;
  if (!solveFromPosition(state, 0)) return null;
  return toMatrix(state.cells, state.geometry.size);
}

/**
 * Counts solutions for a grid up to `maxLimit` with an optional search step budget.
 */
export function countSudokuSolutionsWithBudget(
  grid: RawNumericMatrix,
  maxLimit: number,
  maxSteps: number
): BudgetedSolutionCount {
  if (maxLimit <= 0) {
    return { count: 0, exhausted: false };
  }
  const state = createBitmaskState(grid);
  if (!state) {
    return { count: 0, exhausted: false };
  }
  const counter: CountSearchState = {
    total: 0,
    steps: 0,
    maxSteps,
    exhausted: false,
  };
  countFromPosition(state, 0, maxLimit, counter);
  return { count: counter.total, exhausted: counter.exhausted };
}

/**
 * Counts the number of solutions for a grid up to maxLimit.
 */
export function countSudokuSolutions(grid: RawNumericMatrix, maxLimit = 2): number {
  return countSudokuSolutionsWithBudget(grid, maxLimit, Number.POSITIVE_INFINITY).count;
}
