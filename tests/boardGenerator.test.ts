import { describe, it, expect } from 'vitest';
import {
  generateSolvedSudokuBoard,
  generateSudokuPuzzle,
  createEmptyGrid,
} from '../src/engine/boardGenerator';
import { countSudokuSolutions } from '../src/engine/boardSolver';
import { findConflictCells } from '../src/engine/validator';
import { BoardSize, DifficultyLevel } from '../src/types/sudoku.types';

describe('boardGenerator', () => {
  it('creates empty matrices for 9×9, 12×12, and 16×16', () => {
    for (const size of [9, 12, 16] as const) {
      const grid = createEmptyGrid(size);
      expect(grid.length).toBe(size);
      expect(grid[0].length).toBe(size);
      expect(grid.every((row) => row.every((c) => c === 0))).toBe(true);
    }
  });

  it('generates valid conflict-free solution boards for 9×9, 12×12, and 16×16', () => {
    for (const size of [9, 12, 16] as const) {
      const solution = generateSolvedSudokuBoard(size);
      expect(solution.length).toBe(size);
      expect(solution.every((row) => row.length === size)).toBe(true);
      expect(solution.every((row) => row.every((v) => v >= 1 && v <= size))).toBe(true);
      expect(findConflictCells(solution).size).toBe(0);
    }
  });

  it('generates puzzles with guaranteed unique solution across all sizes and difficulties', () => {
    const minCluesBySize: Record<BoardSize, Record<DifficultyLevel, number>> = {
      9: { easy: 38, medium: 32, hard: 27, expert: 23 },
      12: { easy: 78, medium: 66, hard: 56, expert: 48 },
      16: { easy: 152, medium: 132, hard: 116, expert: 102 },
    };

    for (const size of [9, 12, 16] as const) {
      for (const [level, minClues] of Object.entries(minCluesBySize[size]) as [
        DifficultyLevel,
        number,
      ][]) {
        const puzzle = generateSudokuPuzzle(level, size);
        expect(puzzle.boardSize).toBe(size);
        expect(puzzle.difficulty).toBe(level);
        expect(puzzle.initialGrid.length).toBe(size);
        expect(puzzle.solutionGrid.length).toBe(size);

        const clueCount = puzzle.initialGrid.flat().filter((v) => v !== 0).length;
        expect(clueCount).toBeGreaterThanOrEqual(minClues);
        expect(puzzle.solutionGrid.every((row) => row.every((v) => v >= 1 && v <= size))).toBe(
          true
        );
        expect(findConflictCells(puzzle.solutionGrid).size).toBe(0);

        const solutionsCount = countSudokuSolutions(puzzle.initialGrid, 2);
        expect(solutionsCount).toBe(1);
      }
    }
  });
});
