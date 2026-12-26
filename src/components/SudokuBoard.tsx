import React from 'react';
import { BoardSize, CellCoordinate, SudokuBoardMatrix, SudokuDigit } from '../types/sudoku.types';
import { GamePreferenceSettings } from '../types/settings.types';
import { getBoardConfig, resolveBoardSize } from '../engine/boardConfig';
import { areCellsPeers } from '../engine/validator';
import { resolveActiveDigit } from '../engine/gameEngine';
import { SudokuCell } from './SudokuCell';

export { resolveActiveDigit };

const BOARD_MAX_WIDTH_CLASSES: Record<BoardSize, string> = {
  9: 'max-w-[500px]',
  12: 'max-w-[580px]',
  16: 'max-w-[680px]',
};

const OUTER_BOX_GRID_CLASSES: Record<BoardSize, string> = {
  9: 'grid-cols-3 grid-rows-3 gap-1.5',
  12: 'grid-cols-3 grid-rows-4 gap-1',
  16: 'grid-cols-4 grid-rows-4 gap-1',
};

const INNER_CELL_GRID_CLASSES: Record<BoardSize, string> = {
  9: 'grid-cols-3 grid-rows-3',
  12: 'grid-cols-4 grid-rows-3',
  16: 'grid-cols-4 grid-rows-4',
};

interface SudokuBoardProps {
  readonly board: SudokuBoardMatrix;
  readonly selectedCell: CellCoordinate | null;
  readonly selectedDigit: SudokuDigit | null;
  readonly settings: GamePreferenceSettings;
  readonly onCellClick: (row: number, col: number) => void;
  readonly onCellContextMenu: (row: number, col: number) => void;
}

export const SudokuBoard: React.FC<SudokuBoardProps> = ({
  board,
  selectedCell,
  selectedDigit,
  settings,
  onCellClick,
  onCellContextMenu,
}) => {
  const boardSize = resolveBoardSize(board.length);
  const config = getBoardConfig(boardSize);
  const activeDigit = resolveActiveDigit(selectedDigit, selectedCell, board);

  const boxRowIndices = Array.from({ length: config.boxGridRows }, (_, i) => i);
  const boxColIndices = Array.from({ length: config.boxGridCols }, (_, i) => i);
  const innerRowIndices = Array.from({ length: config.boxRows }, (_, i) => i);
  const innerColIndices = Array.from({ length: config.boxCols }, (_, i) => i);

  return (
    <div
      onContextMenu={(event) => event.preventDefault()}
      className={`w-full ${BOARD_MAX_WIDTH_CLASSES[boardSize]} aspect-square mx-auto bg-slate-400 dark:bg-slate-700 p-1.5 rounded-2xl shadow-xl border-2 border-slate-400 dark:border-slate-700`}
    >
      <div
        className={`grid ${OUTER_BOX_GRID_CLASSES[boardSize]} w-full h-full bg-slate-400 dark:bg-slate-700 rounded-xl overflow-hidden`}
      >
        {boxRowIndices.map((boxRow) =>
          boxColIndices.map((boxCol) => (
            <div
              key={`box-${boxRow}-${boxCol}`}
              className={`grid ${INNER_CELL_GRID_CLASSES[boardSize]} gap-[1px] bg-slate-300 dark:bg-slate-800 rounded-lg overflow-hidden`}
            >
              {innerRowIndices.map((innerRow) =>
                innerColIndices.map((innerCol) => {
                  const r = boxRow * config.boxRows + innerRow;
                  const c = boxCol * config.boxCols + innerCol;
                  const cell = board[r][c];
                  const isSelected = selectedCell?.row === r && selectedCell?.col === c;
                  const isPeer = selectedCell
                    ? areCellsPeers(selectedCell.row, selectedCell.col, r, c, boardSize)
                    : false;
                  const isMatchingDigit =
                    activeDigit !== null && cell.currentValue === activeDigit;

                  return (
                    <SudokuCell
                      key={`cell-${r}-${c}`}
                      boardSize={boardSize}
                      cell={cell}
                      isSelected={isSelected}
                      isPeer={isPeer}
                      isMatchingDigit={isMatchingDigit}
                      activeDigit={activeDigit}
                      settings={settings}
                      onClick={onCellClick}
                      onContextMenu={onCellContextMenu}
                    />
                  );
                })
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
