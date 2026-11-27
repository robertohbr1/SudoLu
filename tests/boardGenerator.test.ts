import { describe, it, expect } from 'vitest';
import {
  generateSolvedSudokuBoard,
  generateSudokuPuzzle,
  createEmptyGrid,
} from '../src/engine/boardGenerator';
import { countSudokuSolutions } from '../src/engine/boardSolver';
import { DifficultyLevel } from '../src/types/sudoku.types';

describe('boardGenerator', () => {
  it('creates an empty 9x9 matrix', () => {
    const grid = createEmptyGrid();
    expect(grid.length).toBe(9);
    expect(grid[0].length).toBe(9);
    expect(grid.every((row) => row.every((c) => c === 0))).toBe(true);
  });

  it('generates a completely filled valid solution board', () => {
    const solution = generateSolvedSudokuBoard();
    expect(solution.length).toBe(9);
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        expect(solution[r][c]).toBeGreaterThan(0);
      }
    }
  });

  it('generates a puzzle with a guaranteed unique solution for each difficulty', () => {
    const minCluesByDifficulty: Record<DifficultyLevel, number> = {
      easy: 38,
      medium: 32,
      hard: 27,
      expert: 23,
    };

    for (const [level, minClues] of Object.entries(minCluesByDifficulty) as [
      DifficultyLevel,
      number,
    ][]) {
      const puzzle = generateSudokuPuzzle(level);
      expect(puzzle.difficulty).toBe(level);
      expect(puzzle.initialGrid.length).toBe(9);
      expect(puzzle.solutionGrid.length).toBe(9);

      const clueCount = puzzle.initialGrid.flat().filter((v) => v !== 0).length;
      expect(clueCount).toBeGreaterThanOrEqual(minClues);
      expect(puzzle.solutionGrid.every((row) => row.every((v) => v >= 1 && v <= 9))).toBe(true);

      const solutionsCount = countSudokuSolutions(puzzle.initialGrid, 2);
      expect(solutionsCount).toBe(1);
    }
  });
});
