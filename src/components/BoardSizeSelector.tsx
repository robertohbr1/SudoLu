import React from 'react';
import { BoardSize } from '../types/sudoku.types';
import { SUPPORTED_BOARD_SIZES, getBoardConfig } from '../engine/boardConfig';

interface BoardSizeSelectorProps {
  readonly currentSize: BoardSize;
  readonly onSelectSize: (size: BoardSize) => void;
}

export const BoardSizeSelector: React.FC<BoardSizeSelectorProps> = ({
  currentSize,
  onSelectSize,
}) => {
  return (
    <div
      role="group"
      aria-label="Tamanho do tabuleiro"
      className="flex bg-slate-200/80 dark:bg-slate-800/80 p-1 rounded-xl text-sm font-medium shrink-0"
    >
      {SUPPORTED_BOARD_SIZES.map((size) => {
        const isActive = currentSize === size;
        const { label } = getBoardConfig(size);
        return (
          <button
            key={size}
            type="button"
            aria-pressed={isActive}
            onClick={() => {
              if (!isActive) {
                onSelectSize(size);
              }
            }}
            className={`py-1.5 px-3 rounded-lg transition-all duration-150 whitespace-nowrap ${
              isActive
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 font-semibold shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
};
