import { BoardSize, CellValue, RawNumericMatrix } from '../types/sudoku.types';
import { DEFAULT_BOARD_SIZE, getBoardConfig, resolveBoardSize } from './boardConfig';

/**
 * Determines whether two cells share the same row, column, or box.
 */
export function areCellsPeers(
  r1: number,
  c1: number,
  r2: number,
  c2: number,
  boardSize: BoardSize = DEFAULT_BOARD_SIZE
): boolean {
  if (r1 === r2 && c1 === c2) return false;
  if (r1 === r2 || c1 === c2) return true;
  const { boxRows, boxCols } = getBoardConfig(boardSize);
  return (
    Math.floor(r1 / boxRows) === Math.floor(r2 / boxRows) &&
    Math.floor(c1 / boxCols) === Math.floor(c2 / boxCols)
  );
}

function recordUnitConflicts(
  entries: readonly { readonly value: CellValue; readonly key: string }[],
  conflictKeys: Set<string>
): void {
  const firstSeen = new Map<CellValue, string>();
  for (const { value, key } of entries) {
    if (value === 0) continue;
    const existing = firstSeen.get(value);
    if (existing !== undefined) {
      conflictKeys.add(existing);
      conflictKeys.add(key);
    } else {
      firstSeen.set(value, key);
    }
  }
}

/**
 * Identifies all cells that conflict with another cell in the same row, column, or box.
 */
export function findConflictCells(grid: RawNumericMatrix): Set<string> {
  const config = getBoardConfig(resolveBoardSize(grid.length));
  const { size, boxRows, boxCols, boxGridRows, boxGridCols } = config;
  const conflictKeys = new Set<string>();

  // Rows
  for (let r = 0; r < size; r++) {
    const entries: { readonly value: CellValue; readonly key: string }[] = [];
    for (let c = 0; c < size; c++) {
      entries.push({ value: grid[r][c], key: `${r},${c}` });
    }
    recordUnitConflicts(entries, conflictKeys);
  }

  // Columns
  for (let c = 0; c < size; c++) {
    const entries: { readonly value: CellValue; readonly key: string }[] = [];
    for (let r = 0; r < size; r++) {
      entries.push({ value: grid[r][c], key: `${r},${c}` });
    }
    recordUnitConflicts(entries, conflictKeys);
  }

  // Boxes
  for (let boxRow = 0; boxRow < boxGridRows; boxRow++) {
    for (let boxCol = 0; boxCol < boxGridCols; boxCol++) {
      const startRow = boxRow * boxRows;
      const startCol = boxCol * boxCols;
      const entries: { readonly value: CellValue; readonly key: string }[] = [];
      for (let r = startRow; r < startRow + boxRows; r++) {
        for (let c = startCol; c < startCol + boxCols; c++) {
          entries.push({ value: grid[r][c], key: `${r},${c}` });
        }
      }
      recordUnitConflicts(entries, conflictKeys);
    }
  }

  return conflictKeys;
}

/**
 * Verifies whether the board is completely filled and matches the solution grid.
 */
export function isBoardCompletedSuccessfully(
  grid: RawNumericMatrix,
  solutionGrid: RawNumericMatrix
): boolean {
  const size = grid.length;
  if (size === 0 || solutionGrid.length !== size) return false;

  for (let r = 0; r < size; r++) {
    if (grid[r].length !== size || solutionGrid[r].length !== size) return false;
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === 0) return false;
      if (grid[r][c] !== solutionGrid[r][c]) return false;
    }
  }
  return true;
}
