import React from 'react';
import { CellCoordinate, SudokuBoardMatrix, SudokuDigit } from '../types/sudoku.types';
import { GamePreferenceSettings } from '../types/settings.types';
import { areCellsPeers } from '../engine/validator';
import { resolveActiveDigit } from '../engine/gameEngine';
import { SudokuCell } from './SudokuCell';

export { resolveActiveDigit };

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
  const activeDigit = resolveActiveDigit(selectedDigit, selectedCell, board);

  return (
    <div
      onContextMenu={(event) => event.preventDefault()}
      className="w-full max-w-[500px] aspect-square mx-auto bg-slate-400 dark:bg-slate-700 p-1.5 rounded-2xl shadow-xl border-2 border-slate-400 dark:border-slate-700"
    >
      <div className="grid grid-cols-3 grid-rows-3 gap-1.5 w-full h-full bg-slate-400 dark:bg-slate-700 rounded-xl overflow-hidden">
        {[0, 1, 2].map((boxRow) =>
          [0, 1, 2].map((boxCol) => (
            <div
              key={`box-${boxRow}-${boxCol}`}
              className="grid grid-cols-3 grid-rows-3 gap-[1px] bg-slate-300 dark:bg-slate-800 rounded-lg overflow-hidden"
            >
              {[0, 1, 2].map((innerRow) =>
                [0, 1, 2].map((innerCol) => {
                  const r = boxRow * 3 + innerRow;
                  const c = boxCol * 3 + innerCol;
                  const cell = board[r][c];
                  const isSelected = selectedCell?.row === r && selectedCell?.col === c;
                  const isPeer = selectedCell
                    ? areCellsPeers(selectedCell.row, selectedCell.col, r, c)
                    : false;
                  const isMatchingDigit =
                    activeDigit !== null && cell.currentValue === activeDigit;

                  return (
                    <SudokuCell
                      key={`cell-${r}-${c}`}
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
