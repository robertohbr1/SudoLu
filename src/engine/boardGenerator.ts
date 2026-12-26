import {
  BoardSize,
  CellValue,
  DifficultyLevel,
  RawNumericMatrix,
  SudokuDigit,
  SudokuPuzzlePackage,
} from '../types/sudoku.types';
import { BoardConfig, DEFAULT_BOARD_SIZE, getBoardConfig } from './boardConfig';
import {
  countSudokuSolutionsWithBudget,
  MutableMatrix,
  solveSudokuPuzzle,
} from './boardSolver';

/**
 * Shuffles an array using Fisher-Yates algorithm without mutating the input.
 */
function shuffleNumbers<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Fills a 3x3 diagonal box with a random permutation of numbers 1–9.
 */
function fillDiagonalBox(grid: MutableMatrix, startRow: number, startCol: number): void {
  const digits = shuffleNumbers<SudokuDigit>([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  let idx = 0;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      grid[startRow + r][startCol + c] = digits[idx++];
    }
  }
}

/**
 * Creates an empty grid filled with zeros for the given board size.
 */
export function createEmptyGrid(boardSize: BoardSize = DEFAULT_BOARD_SIZE): MutableMatrix {
  return Array.from({ length: boardSize }, () => Array(boardSize).fill(0) as CellValue[]);
}

function buildCanonicalSolvedGrid(config: BoardConfig): MutableMatrix {
  const { size, boxRows, boxCols } = config;
  return Array.from({ length: size }, (_, r) =>
    Array.from(
      { length: size },
      (_, c) => (((r % boxRows) * boxCols + Math.floor(r / boxRows) + c) % size + 1) as CellValue
    )
  );
}

function buildShuffledGroupOrder(groupCount: number, groupSize: number): number[] {
  const groupOrder = shuffleNumbers(Array.from({ length: groupCount }, (_, i) => i));
  const indices: number[] = [];
  for (const group of groupOrder) {
    const innerOrder = shuffleNumbers(Array.from({ length: groupSize }, (_, i) => i));
    for (const inner of innerOrder) {
      indices.push(group * groupSize + inner);
    }
  }
  return indices;
}

function generatePermutedSolvedBoard(config: BoardConfig): RawNumericMatrix {
  const { size, boxRows, boxCols, boxGridRows, boxGridCols, digits } = config;
  const base = buildCanonicalSolvedGrid(config);
  const symbolMap = shuffleNumbers(digits);
  const rowOrder = buildShuffledGroupOrder(boxGridRows, boxRows);
  const colOrder = buildShuffledGroupOrder(boxGridCols, boxCols);

  let board: MutableMatrix = rowOrder.map((srcRow) =>
    colOrder.map((srcCol) => {
      const value = base[srcRow][srcCol];
      return symbolMap[value - 1];
    })
  );

  // Only square-box boards preserve box geometry under transposition;
  // transposing 12×12 would turn 3×4 boxes into 4×3 boxes.
  if (boxRows === boxCols && Math.random() < 0.5) {
    board = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => board[c][r])
    );
  }

  return board;
}

/**
 * Generates a complete, valid Sudoku solution grid for the given board size.
 */
export function generateSolvedSudokuBoard(
  boardSize: BoardSize = DEFAULT_BOARD_SIZE
): RawNumericMatrix {
  if (boardSize !== 9) {
    return generatePermutedSolvedBoard(getBoardConfig(boardSize));
  }

  while (true) {
    const grid = createEmptyGrid(9);
    fillDiagonalBox(grid, 0, 0);
    fillDiagonalBox(grid, 3, 3);
    fillDiagonalBox(grid, 6, 6);

    const solution = solveSudokuPuzzle(grid);
    if (solution) return solution;
  }
}

/**
 * Returns target clue ranges for each difficulty and board size.
 */
function getClueRangeForDifficulty(
  level: DifficultyLevel,
  boardSize: BoardSize
): { readonly min: number; readonly max: number } {
  if (boardSize === 12) {
    switch (level) {
      case 'easy':
        return { min: 78, max: 86 };
      case 'medium':
        return { min: 66, max: 74 };
      case 'hard':
        return { min: 56, max: 64 };
      case 'expert':
        return { min: 48, max: 55 };
    }
  }

  if (boardSize === 16) {
    switch (level) {
      case 'easy':
        return { min: 152, max: 164 };
      case 'medium':
        return { min: 132, max: 144 };
      case 'hard':
        return { min: 116, max: 128 };
      case 'expert':
        return { min: 102, max: 114 };
    }
  }

  switch (level) {
    case 'easy':
      return { min: 38, max: 42 };
    case 'medium':
      return { min: 32, max: 36 };
    case 'hard':
      return { min: 27, max: 31 };
    case 'expert':
      return { min: 23, max: 26 };
  }
}

function getUniquenessStepBudget(boardSize: BoardSize): number {
  if (boardSize === 12) return 5000;
  if (boardSize === 16) return 4000;
  return Number.POSITIVE_INFINITY;
}

/**
 * Fast O(N) check for whether an empty cell has only one legal candidate.
 */
function hasSingleLegalCandidateAt(
  grid: RawNumericMatrix,
  row: number,
  col: number,
  config: BoardConfig
): boolean {
  const { size, boxRows, boxCols } = config;
  let usedMask = 0;

  for (let i = 0; i < size; i++) {
    const rowVal = grid[row][i];
    if (rowVal !== 0) usedMask |= 1 << rowVal;
    const colVal = grid[i][col];
    if (colVal !== 0) usedMask |= 1 << colVal;
  }

  const startRow = Math.floor(row / boxRows) * boxRows;
  const startCol = Math.floor(col / boxCols) * boxCols;
  for (let r = startRow; r < startRow + boxRows; r++) {
    for (let c = startCol; c < startCol + boxCols; c++) {
      const boxVal = grid[r][c];
      if (boxVal !== 0) usedMask |= 1 << boxVal;
    }
  }

  let usedCount = 0;
  let bits = usedMask >>> 1;
  while (bits !== 0) {
    bits &= bits - 1;
    usedCount += 1;
  }
  return usedCount === size - 1;
}

/**
 * Generates a full puzzle package with guaranteed single solution.
 */
export function generateSudokuPuzzle(
  level: DifficultyLevel,
  boardSize: BoardSize = DEFAULT_BOARD_SIZE
): SudokuPuzzlePackage {
  const config = getBoardConfig(boardSize);
  const { size, totalCells } = config;
  const solution = generateSolvedSudokuBoard(boardSize);
  const puzzle = solution.map((r) => [...r]);
  const range = getClueRangeForDifficulty(level, boardSize);
  const targetClues = Math.floor(Math.random() * (range.max - range.min + 1)) + range.min;
  const stepBudget = getUniquenessStepBudget(boardSize);

  const positions: [number, number][] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      positions.push([r, c]);
    }
  }
  const shuffledPositions = shuffleNumbers(positions);

  let currentClues = totalCells;
  for (const [r, c] of shuffledPositions) {
    if (currentClues <= targetClues) break;
    const backup = puzzle[r][c];
    puzzle[r][c] = 0;

    if (hasSingleLegalCandidateAt(puzzle, r, c, config)) {
      currentClues -= 1;
      continue;
    }

    const check = countSudokuSolutionsWithBudget(puzzle, 2, stepBudget);
    if (check.exhausted || check.count !== 1) {
      puzzle[r][c] = backup;
    } else {
      currentClues -= 1;
    }
  }

  return {
    boardSize,
    initialGrid: puzzle,
    solutionGrid: solution,
    difficulty: level,
  };
}
