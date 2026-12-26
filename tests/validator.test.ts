import { describe, it, expect } from 'vitest';
import {
  areCellsPeers,
  findConflictCells,
  isBoardCompletedSuccessfully,
} from '../src/engine/validator';
import { CellValue, RawNumericMatrix, SudokuDigit } from '../src/types/sudoku.types';

describe('validator', () => {
  it('correctly identifies peers (row, column, box) for 9×9', () => {
    expect(areCellsPeers(0, 0, 0, 0)).toBe(false);
    expect(areCellsPeers(0, 0, 0, 8)).toBe(true);
    expect(areCellsPeers(0, 0, 8, 0)).toBe(true);
    expect(areCellsPeers(0, 0, 2, 2)).toBe(true);
    expect(areCellsPeers(0, 0, 4, 5)).toBe(false);
  });

  it('correctly identifies peers for 12×12 (3×4 boxes) and 16×16 (4×4 boxes)', () => {
    // 12×12 box (0,0) spans rows 0..2 and cols 0..3
    expect(areCellsPeers(0, 0, 2, 3, 12)).toBe(true);
    expect(areCellsPeers(0, 0, 3, 3, 12)).toBe(false);
    expect(areCellsPeers(0, 0, 2, 4, 12)).toBe(false);

    // 16×16 box (0,0) spans rows 0..3 and cols 0..3
    expect(areCellsPeers(0, 0, 3, 3, 16)).toBe(true);
    expect(areCellsPeers(0, 0, 4, 3, 16)).toBe(false);
    expect(areCellsPeers(0, 0, 3, 4, 16)).toBe(false);
  });

  it('detects conflicting duplicates across row, column, and box', () => {
    const grid: RawNumericMatrix = [
      [5, 5, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ];

    const conflicts = findConflictCells(grid);
    expect(conflicts.has('0,0')).toBe(true);
    expect(conflicts.has('0,1')).toBe(true);
    expect(conflicts.has('0,2')).toBe(false);
  });

  it('detects conflicts in 12×12 rectangular boxes and 16×16 boards', () => {
    const grid12: CellValue[][] = Array.from({ length: 12 }, () => Array(12).fill(0));
    grid12[0][0] = 12;
    grid12[2][3] = 12; // same 3×4 box
    const conflicts12 = findConflictCells(grid12);
    expect(conflicts12.has('0,0')).toBe(true);
    expect(conflicts12.has('2,3')).toBe(true);
    expect(conflicts12.size).toBe(2);

    const grid16: CellValue[][] = Array.from({ length: 16 }, () => Array(16).fill(0));
    grid16[15][0] = 16;
    grid16[15][15] = 16; // same row
    const conflicts16 = findConflictCells(grid16);
    expect(conflicts16.has('15,0')).toBe(true);
    expect(conflicts16.has('15,15')).toBe(true);
    expect(conflicts16.size).toBe(2);
  });

  it('checks successful board completion against solution matrix for 9×9 and 12×12', () => {
    const solved9: RawNumericMatrix = Array.from({ length: 9 }, (_, r) =>
      Array.from(
        { length: 9 },
        (_, c) => (((r * 3 + Math.floor(r / 3) + c) % 9) + 1) as SudokuDigit
      )
    );
    expect(isBoardCompletedSuccessfully(solved9, solved9)).toBe(true);

    const incomplete9: CellValue[][] = solved9.map((row) => [...row]);
    incomplete9[0][0] = 0;
    expect(isBoardCompletedSuccessfully(incomplete9, solved9)).toBe(false);

    const solved12: RawNumericMatrix = Array.from({ length: 12 }, (_, r) =>
      Array.from(
        { length: 12 },
        (_, c) => (((r % 3) * 4 + Math.floor(r / 3) + c) % 12 + 1) as SudokuDigit
      )
    );
    expect(isBoardCompletedSuccessfully(solved12, solved12)).toBe(true);
    expect(isBoardCompletedSuccessfully(solved9, solved12)).toBe(false);
  });
});
