import { describe, it, expect } from 'vitest';
import {
  DEFAULT_BOARD_SIZE,
  SUPPORTED_BOARD_SIZES,
  formatSudokuDigit,
  getBoardConfig,
  parseKeyboardSymbol,
  resolveBoardSize,
  tryGetBoardConfig,
} from '../src/engine/boardConfig';
import { computeArrowNavigation } from '../src/utils/keyboardShortcuts';
import { SudokuDigit } from '../src/types/sudoku.types';

describe('boardConfig', () => {
  it('defines accurate geometry for 9×9, 12×12, and 16×16 boards', () => {
    expect(DEFAULT_BOARD_SIZE).toBe(9);
    expect(SUPPORTED_BOARD_SIZES).toEqual([9, 12, 16]);

    const config9 = getBoardConfig(9);
    expect(config9.boxRows).toBe(3);
    expect(config9.boxCols).toBe(3);
    expect(config9.boxGridRows).toBe(3);
    expect(config9.boxGridCols).toBe(3);
    expect(config9.totalCells).toBe(81);
    expect(config9.digits).toHaveLength(9);

    const config12 = getBoardConfig(12);
    expect(config12.boxRows).toBe(3);
    expect(config12.boxCols).toBe(4);
    expect(config12.boxGridRows).toBe(4);
    expect(config12.boxGridCols).toBe(3);
    expect(config12.totalCells).toBe(144);
    expect(config12.digits).toHaveLength(12);

    const config16 = getBoardConfig(16);
    expect(config16.boxRows).toBe(4);
    expect(config16.boxCols).toBe(4);
    expect(config16.boxGridRows).toBe(4);
    expect(config16.boxGridCols).toBe(4);
    expect(config16.totalCells).toBe(256);
    expect(config16.digits).toHaveLength(16);
  });

  it('validates supported board sizes and rejects invalid dimensions', () => {
    expect(resolveBoardSize(9)).toBe(9);
    expect(resolveBoardSize(12)).toBe(12);
    expect(resolveBoardSize(16)).toBe(16);
    expect(() => resolveBoardSize(4)).toThrow(RangeError);
    expect(() => resolveBoardSize(10)).toThrow(RangeError);

    expect(tryGetBoardConfig(9)?.size).toBe(9);
    expect(tryGetBoardConfig(12)?.size).toBe(12);
    expect(tryGetBoardConfig(16)?.size).toBe(16);
    expect(tryGetBoardConfig(6)).toBeNull();
  });

  it('formats digits 1–16 as single-character symbols', () => {
    const expected = [
      '1', '2', '3', '4', '5', '6', '7', '8', '9',
      'A', 'B', 'C', 'D', 'E', 'F', 'G',
    ];
    for (let d = 1; d <= 16; d++) {
      expect(formatSudokuDigit(d as SudokuDigit)).toBe(expected[d - 1]);
    }
  });

  it('parses keyboard symbols respecting board size and case insensitivity', () => {
    expect(parseKeyboardSymbol('1', 9)).toBe(1);
    expect(parseKeyboardSymbol('9', 9)).toBe(9);
    expect(parseKeyboardSymbol('a', 9)).toBeNull();
    expect(parseKeyboardSymbol('A', 9)).toBeNull();

    expect(parseKeyboardSymbol('a', 12)).toBe(10);
    expect(parseKeyboardSymbol('B', 12)).toBe(11);
    expect(parseKeyboardSymbol('c', 12)).toBe(12);
    expect(parseKeyboardSymbol('d', 12)).toBeNull();

    expect(parseKeyboardSymbol('d', 16)).toBe(13);
    expect(parseKeyboardSymbol('E', 16)).toBe(14);
    expect(parseKeyboardSymbol('f', 16)).toBe(15);
    expect(parseKeyboardSymbol('G', 16)).toBe(16);
    expect(parseKeyboardSymbol('h', 16)).toBeNull();
    expect(parseKeyboardSymbol('0', 16)).toBeNull();
    expect(parseKeyboardSymbol('10', 16)).toBeNull();
  });

  it('clamps arrow key navigation to each board size boundary', () => {
    expect(computeArrowNavigation(null, 1, 0, 12)).toEqual({ row: 0, col: 0 });
    expect(computeArrowNavigation({ row: 8, col: 8 }, 1, 1, 9)).toEqual({ row: 8, col: 8 });
    expect(computeArrowNavigation({ row: 11, col: 11 }, 1, 1, 12)).toEqual({ row: 11, col: 11 });
    expect(computeArrowNavigation({ row: 8, col: 8 }, 1, 1, 12)).toEqual({ row: 9, col: 9 });
    expect(computeArrowNavigation({ row: 15, col: 15 }, 1, 1, 16)).toEqual({ row: 15, col: 15 });
    expect(computeArrowNavigation({ row: 0, col: 0 }, -1, -1, 16)).toEqual({ row: 0, col: 0 });
  });
});
