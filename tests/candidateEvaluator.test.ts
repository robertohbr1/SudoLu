import { describe, it, expect } from 'vitest';
import {
  computeCellCandidates,
  computeAllBoardCandidates,
  validateCoordinateBounds,
} from '../src/engine/candidateEvaluator';
import { CellValue, RawNumericMatrix } from '../src/types/sudoku.types';

describe('candidateEvaluator', () => {
  it('throws RangeError when coordinates are out of bounds for 9, 12, and 16', () => {
    expect(() => validateCoordinateBounds(-1, 4)).toThrow(RangeError);
    expect(() => validateCoordinateBounds(9, 4)).toThrow(RangeError);
    expect(() => validateCoordinateBounds(2, -1)).toThrow(RangeError);
    expect(() => validateCoordinateBounds(2, 9)).toThrow(RangeError);

    expect(() => validateCoordinateBounds(11, 11, 12)).not.toThrow();
    expect(() => validateCoordinateBounds(12, 0, 12)).toThrow(RangeError);
    expect(() => validateCoordinateBounds(15, 15, 16)).not.toThrow();
    expect(() => validateCoordinateBounds(0, 16, 16)).toThrow(RangeError);
  });

  it('returns empty set if cell is already occupied', () => {
    const grid: RawNumericMatrix = [
      [5, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ];

    const candidates = computeCellCandidates(grid, 0, 0);
    expect(candidates.size).toBe(0);
  });

  it('excludes digits present in the same row, column, or 3x3 box', () => {
    const grid: RawNumericMatrix = [
      [0, 1, 2, 0, 0, 0, 0, 0, 0],
      [3, 4, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [5, 0, 0, 0, 0, 0, 0, 0, 0],
      [6, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 7],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ];

    const candidates = computeCellCandidates(grid, 0, 0);
    expect(Array.from(candidates).sort()).toEqual([7, 8, 9]);
  });

  it('excludes digits inside 12×12 rectangular 3×4 boxes and computes 144/256 cells', () => {
    const grid12: CellValue[][] = Array.from({ length: 12 }, () => Array(12).fill(0));
    grid12[0][1] = 10;
    grid12[2][3] = 11; // same 3×4 box as (0,0)
    grid12[5][0] = 12; // same column

    const candidates12 = computeCellCandidates(grid12, 0, 0);
    expect(candidates12.has(10)).toBe(false);
    expect(candidates12.has(11)).toBe(false);
    expect(candidates12.has(12)).toBe(false);
    expect(candidates12.size).toBe(9);

    const all12 = computeAllBoardCandidates(Array.from({ length: 12 }, () => Array(12).fill(0)));
    expect(all12.size).toBe(144);
    expect(all12.get('0,0')?.size).toBe(12);

    const all16 = computeAllBoardCandidates(Array.from({ length: 16 }, () => Array(16).fill(0)));
    expect(all16.size).toBe(256);
    expect(all16.get('0,0')?.size).toBe(16);
  });

  it('computes candidates for all 81 board cells', () => {
    const emptyGrid: RawNumericMatrix = Array.from({ length: 9 }, () => Array(9).fill(0));
    const all = computeAllBoardCandidates(emptyGrid);
    expect(all.size).toBe(81);
    expect(all.get('0,0')?.size).toBe(9);
  });
});
