import { describe, it, expect } from 'vitest';
import {
  solveSudokuPuzzle,
  countSudokuSolutions,
  cloneNumericMatrix,
} from '../src/engine/boardSolver';
import { RawNumericMatrix, SudokuDigit } from '../src/types/sudoku.types';

describe('boardSolver', () => {
  const samplePuzzle: RawNumericMatrix = [
    [5, 3, 0, 0, 7, 0, 0, 0, 0],
    [6, 0, 0, 1, 9, 5, 0, 0, 0],
    [0, 9, 8, 0, 0, 0, 0, 6, 0],
    [8, 0, 0, 0, 6, 0, 0, 0, 3],
    [4, 0, 0, 8, 0, 3, 0, 0, 1],
    [7, 0, 0, 0, 2, 0, 0, 0, 6],
    [0, 6, 0, 0, 0, 0, 2, 8, 0],
    [0, 0, 0, 4, 1, 9, 0, 0, 5],
    [0, 0, 0, 0, 8, 0, 0, 7, 9],
  ];

  it('clones a 9x9 matrix immutably', () => {
    const clone = cloneNumericMatrix(samplePuzzle);
    expect(clone).toEqual(samplePuzzle);
    clone[0][0] = 9;
    expect(samplePuzzle[0][0]).toBe(5);
  });

  it('solves a valid Sudoku puzzle correctly', () => {
    const solution = solveSudokuPuzzle(samplePuzzle);
    expect(solution).not.toBeNull();
    if (!solution) return;

    // Check no zeros
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        expect(solution[r][c]).toBeGreaterThan(0);
        expect(solution[r][c]).toBeLessThanOrEqual(9);
      }
    }
  });

  it('counts exactly 1 solution for a standard single-solution puzzle', () => {
    const count = countSudokuSolutions(samplePuzzle, 2);
    expect(count).toBe(1);
  });

  it('returns 0 solutions for an impossible puzzle with conflicts', () => {
    const impossible: RawNumericMatrix = samplePuzzle.map((r) => [...r]);
    // Introduce conflict in row 0
    (impossible as number[][])[0][2] = 5;
    const solution = solveSudokuPuzzle(impossible);
    expect(solution).toBeNull();
    expect(countSudokuSolutions(impossible, 2)).toBe(0);
  });

  it('regression: rejects a completely filled grid that contains duplicate conflicts', () => {
    const invalidFullGrid: RawNumericMatrix = Array.from({ length: 9 }, () =>
      Array.from({ length: 9 }, () => 1 as SudokuDigit)
    );
    expect(solveSudokuPuzzle(invalidFullGrid)).toBeNull();
    expect(countSudokuSolutions(invalidFullGrid, 2)).toBe(0);
  });

  it('rejects column and 3x3 box duplicate conflicts', () => {
    const colConflict: RawNumericMatrix = samplePuzzle.map((r) => [...r]);
    // samplePuzzle[0][0] is 5 -> put 5 in (3, 0) (different box, same column)
    (colConflict as number[][])[3][0] = 5;
    expect(solveSudokuPuzzle(colConflict)).toBeNull();
    expect(countSudokuSolutions(colConflict, 2)).toBe(0);

    const boxConflict: RawNumericMatrix = samplePuzzle.map((r) => [...r]);
    // samplePuzzle[2][1] is 9 -> put 9 in (0, 2) (different row/col, same top-left box)
    (boxConflict as number[][])[0][2] = 9;
    expect(solveSudokuPuzzle(boxConflict)).toBeNull();
    expect(countSudokuSolutions(boxConflict, 2)).toBe(0);
  });

  it('respects maxLimit when counting solutions on under-constrained grids', () => {
    const emptyGrid: RawNumericMatrix = Array.from({ length: 9 }, () => Array(9).fill(0));
    expect(countSudokuSolutions(emptyGrid, 0)).toBe(0);
    expect(countSudokuSolutions(emptyGrid, 2)).toBe(2);
    expect(countSudokuSolutions(emptyGrid, 5)).toBe(5);
  });

  it('returns null and 0 for an unsolvable grid with no direct initial peer conflicts', () => {
    // Row 0 lacks 1 only at (0, 0) after placing 1s in the remaining boxes/rows,
    // while column 0 already contains 1 at (3, 0) -> no direct peer conflict at init, yet unsolvable.
    const unsolvable: RawNumericMatrix = [
      [0, 2, 3, 4, 5, 6, 7, 8, 9],
      [4, 5, 6, 0, 0, 0, 0, 0, 0],
      [7, 8, 9, 0, 0, 0, 0, 0, 0],
      [1, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ];
    expect(solveSudokuPuzzle(unsolvable)).toBeNull();
    expect(countSudokuSolutions(unsolvable, 2)).toBe(0);
  });

  it('solves and rejects rectangular 3×4 box conflicts on 12×12 grids', () => {
    const solved12: number[][] = Array.from({ length: 12 }, (_, r) =>
      Array.from({ length: 12 }, (_, c) => (((r % 3) * 4 + Math.floor(r / 3) + c) % 12) + 1)
    );
    const puzzle12 = solved12.map((row) => [...row]);
    puzzle12[0][0] = 0;
    puzzle12[0][1] = 0;
    puzzle12[5][7] = 0;

    const solution = solveSudokuPuzzle(puzzle12 as RawNumericMatrix);
    expect(solution).toEqual(solved12);
    expect(countSudokuSolutions(puzzle12 as RawNumericMatrix, 2)).toBe(1);

    const conflictBox12 = solved12.map((row) => [...row]);
    conflictBox12[2][3] = conflictBox12[0][0]; // same 3×4 box
    expect(solveSudokuPuzzle(conflictBox12 as RawNumericMatrix)).toBeNull();
    expect(countSudokuSolutions(conflictBox12 as RawNumericMatrix, 2)).toBe(0);
  });

  it('solves and counts unique solutions on 16×16 grids', () => {
    const solved16: number[][] = Array.from({ length: 16 }, (_, r) =>
      Array.from({ length: 16 }, (_, c) => (((r % 4) * 4 + Math.floor(r / 4) + c) % 16) + 1)
    );
    const puzzle16 = solved16.map((row) => [...row]);
    puzzle16[0][0] = 0;
    puzzle16[3][3] = 0;
    puzzle16[15][15] = 0;

    const solution = solveSudokuPuzzle(puzzle16 as RawNumericMatrix);
    expect(solution).toEqual(solved16);
    expect(countSudokuSolutions(puzzle16 as RawNumericMatrix, 2)).toBe(1);

    const conflictBox16 = solved16.map((row) => [...row]);
    conflictBox16[3][3] = conflictBox16[0][0]; // same 4×4 box
    expect(solveSudokuPuzzle(conflictBox16 as RawNumericMatrix)).toBeNull();
    expect(countSudokuSolutions(conflictBox16 as RawNumericMatrix, 2)).toBe(0);
  });
});
