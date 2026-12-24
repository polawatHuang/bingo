import { randomInt } from 'node:crypto';
import { HttpError } from '../lib/http.js';

const patternNames = {
  HORIZONTAL: 'Horizontal Line',
  VERTICAL: 'Vertical Line',
  DIAGONAL_LEFT: 'Diagonal Left',
  DIAGONAL_RIGHT: 'Diagonal Right',
  FOUR_CORNERS: 'Four Corners',
  X: 'X Pattern',
  FULL_HOUSE: 'Full House',
  BORDER: 'Border',
  PLUS: 'Plus Sign',
  T: 'T Pattern',
  L: 'L Pattern',
};

export function createBuiltinPatterns(gridSize) {
  const index = (row, column) => row * gridSize + column;
  const all = Array.from({ length: gridSize * gridSize }, (_, cell) => cell);
  const horizontal = Array.from({ length: gridSize }, (_, row) =>
    Array.from({ length: gridSize }, (_, column) => index(row, column)));
  const vertical = Array.from({ length: gridSize }, (_, column) =>
    Array.from({ length: gridSize }, (_, row) => index(row, column)));
  const diagonalLeft = Array.from({ length: gridSize }, (_, cell) => index(cell, cell));
  const diagonalRight = Array.from({ length: gridSize }, (_, cell) => index(cell, gridSize - cell - 1));
  const center = Math.floor(gridSize / 2);
  const definitions = [
    ['HORIZONTAL', horizontal],
    ['VERTICAL', vertical],
    ['DIAGONAL_LEFT', [diagonalLeft]],
    ['DIAGONAL_RIGHT', [diagonalRight]],
    ['FOUR_CORNERS', [[index(0, 0), index(0, gridSize - 1), index(gridSize - 1, 0), index(gridSize - 1, gridSize - 1)]]],
    ['X', [[...new Set([...diagonalLeft, ...diagonalRight])]]],
    ['FULL_HOUSE', [all]],
    ['BORDER', [all.filter((cell) => {
      const row = Math.floor(cell / gridSize);
      const column = cell % gridSize;
      return row === 0 || column === 0 || row === gridSize - 1 || column === gridSize - 1;
    })]],
    ['PLUS', [[
      ...Array.from({ length: gridSize }, (_, cell) => index(center, cell)),
      ...Array.from({ length: gridSize }, (_, cell) => index(cell, center)),
    ].filter((cell, position, cells) => cells.indexOf(cell) === position)]],
    ['T', [[
      ...Array.from({ length: gridSize }, (_, cell) => index(0, cell)),
      ...Array.from({ length: gridSize }, (_, cell) => index(cell, center)),
    ].filter((cell, position, cells) => cells.indexOf(cell) === position)]],
    ['L', [[
      ...Array.from({ length: gridSize }, (_, cell) => index(cell, 0)),
      ...Array.from({ length: gridSize }, (_, cell) => index(gridSize - 1, cell)),
    ].filter((cell, position, cells) => cells.indexOf(cell) === position)]],
  ];

  return definitions.map(([type, groups]) => ({
    name: patternNames[type],
    description: `${patternNames[type]} winning pattern`,
    gridSize,
    patternType: type,
    systemKey: `${gridSize}:${type}`,
    cellsJson: groups,
    isSystem: true,
  }));
}

export function validatePatternGroups(groups, gridSize, freeCenter = false) {
  if (!Array.isArray(groups) || groups.length === 0) {
    throw new HttpError(400, 'Select at least one winning cell.', 'VALIDATION_ERROR');
  }
  const maximumCell = gridSize * gridSize;
  for (const group of groups) {
    if (!Array.isArray(group) || group.length === 0) {
      throw new HttpError(400, 'Every winning pattern must contain at least one cell.', 'VALIDATION_ERROR');
    }
    if (new Set(group).size !== group.length) {
      throw new HttpError(400, 'A winning pattern cannot contain duplicate cells.', 'VALIDATION_ERROR');
    }
    if (group.some((cell) => !Number.isInteger(cell) || cell < 0 || cell >= maximumCell)) {
      throw new HttpError(400, 'Winning cells must be within the configured grid.', 'VALIDATION_ERROR');
    }
    if (freeCenter && group.every((cell) => cell === Math.floor(maximumCell / 2))) {
      throw new HttpError(400, 'A pattern cannot be completed by the free cell alone.', 'VALIDATION_ERROR');
    }
  }
  return groups;
}

export function createBingoCard({ gridSize, numberMin, numberMax, freeCenter }) {
  const rangeSize = numberMax - numberMin + 1;
  if (rangeSize < gridSize * gridSize) {
    throw new HttpError(400, 'The configured number range is too small for this card.', 'VALIDATION_ERROR');
  }
  if (freeCenter && gridSize % 2 === 0) {
    throw new HttpError(400, 'A free center cell requires an odd grid size.', 'VALIDATION_ERROR');
  }

  const cells = Array(gridSize * gridSize).fill(null);
  const centerIndex = Math.floor(gridSize * gridSize / 2);
  for (let column = 0; column < gridSize; column += 1) {
    const bandStart = numberMin + Math.floor((column * rangeSize) / gridSize);
    const bandEnd = numberMin + Math.floor(((column + 1) * rangeSize) / gridSize) - 1;
    const pool = Array.from({ length: bandEnd - bandStart + 1 }, (_, offset) => bandStart + offset);
    const requiredNumbers = gridSize - Number(freeCenter && column === Math.floor(gridSize / 2));
    if (pool.length < requiredNumbers) {
      throw new HttpError(400, 'The number range cannot provide enough unique values in each card column.', 'VALIDATION_ERROR');
    }
    for (let row = 0; row < gridSize; row += 1) {
      const cellIndex = row * gridSize + column;
      if (freeCenter && cellIndex === centerIndex) continue;
      const selectedIndex = randomInt(pool.length);
      cells[cellIndex] = pool[selectedIndex];
      pool[selectedIndex] = pool[pool.length - 1];
      pool.pop();
    }
  }
  return cells;
}

export function findWinningPattern(cardNumbers, patterns, drawnNumbers, freeCenter) {
  const drawn = drawnNumbers instanceof Set ? drawnNumbers : new Set(drawnNumbers);
  for (const pattern of patterns) {
    const groups = Array.isArray(pattern.cellsJson?.[0])
      ? pattern.cellsJson
      : [pattern.cellsJson];
    for (const group of groups) {
      const won = group.every((cellIndex) => (
        (freeCenter && cardNumbers[cellIndex] === null)
        || drawn.has(cardNumbers[cellIndex])
      ));
      if (won) return { pattern, winningCells: group };
    }
  }
  return null;
}

export function selectRandomAvailableNumber(numberMin, numberMax, alreadyDrawn) {
  const unavailable = alreadyDrawn instanceof Set ? alreadyDrawn : new Set(alreadyDrawn);
  const available = [];
  for (let number = numberMin; number <= numberMax; number += 1) {
    if (!unavailable.has(number)) available.push(number);
  }
  if (available.length === 0) {
    throw new HttpError(409, 'Every number in this round has already been drawn.', 'NO_NUMBERS_REMAINING');
  }
  return available[randomInt(available.length)];
}
