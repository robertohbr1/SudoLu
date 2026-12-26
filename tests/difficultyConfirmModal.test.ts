import { describe, it, expect } from 'vitest';
import {
  getBoardSizeLabel,
  getDifficultyLabel,
} from '../src/components/DifficultyConfirmModal';

describe('DifficultyConfirmModal helpers', () => {
  it('returns empty string when targetDifficulty is null', () => {
    expect(getDifficultyLabel(null)).toBe('');
  });

  it('returns correct Portuguese label for each difficulty level', () => {
    expect(getDifficultyLabel('easy')).toBe('Fácil');
    expect(getDifficultyLabel('medium')).toBe('Médio');
    expect(getDifficultyLabel('hard')).toBe('Difícil');
    expect(getDifficultyLabel('expert')).toBe('Especialista');
  });

  it('returns correct board size labels', () => {
    expect(getBoardSizeLabel(9)).toBe('9×9');
    expect(getBoardSizeLabel(12)).toBe('12×12');
    expect(getBoardSizeLabel(16)).toBe('16×16');
  });
});
