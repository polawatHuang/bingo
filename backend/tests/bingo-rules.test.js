import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createBingoCard,
  createBuiltinPatterns,
  findWinningPattern,
  selectRandomAvailableNumber,
  validatePatternGroups,
} from '../src/services/bingo-rules.js';

test('standard five-by-five card uses unique B-I-N-G-O number bands and a free center', () => {
  const card = createBingoCard({ gridSize: 5, numberMin: 1, numberMax: 75, freeCenter: true });
  assert.equal(card.length, 25);
  assert.equal(card[12], null);

  for (let column = 0; column < 5; column += 1) {
    const values = card.filter((_, index) => index % 5 === column && card[index] !== null);
    assert.equal(new Set(values).size, values.length);
    const minimum = column * 15 + 1;
    const maximum = minimum + 14;
    assert.ok(values.every((value) => value >= minimum && value <= maximum));
  }
});

test('round number selection never repeats and reports an exhausted range', () => {
  assert.equal(selectRandomAvailableNumber(1, 2, [1]), 2);
  assert.throws(() => selectRandomAvailableNumber(1, 1, [1]), { code: 'NO_NUMBERS_REMAINING' });
});

test('built-in horizontal pattern accepts any row and free center counts as marked', () => {
  const horizontal = createBuiltinPatterns(5).find((pattern) => pattern.patternType === 'HORIZONTAL');
  const card = Array.from({ length: 25 }, (_, cell) => cell === 12 ? null : cell + 1);
  const result = findWinningPattern(card, [horizontal], [11, 12, 14, 15], true);

  assert.deepEqual(result.winningCells, [10, 11, 12, 13, 14]);
});

test('built-in X requires both diagonals instead of either line alone', () => {
  const xPattern = createBuiltinPatterns(5).find((pattern) => pattern.patternType === 'X');
  const card = Array.from({ length: 25 }, (_, cell) => cell === 12 ? null : cell + 1);
  const xCells = xPattern.cellsJson[0];
  const drawn = xCells.filter((cell) => cell !== 12).map((cell) => card[cell]);

  assert.equal(xCells.length, 9);
  assert.equal(findWinningPattern(card, [xPattern], drawn, true).pattern, xPattern);
  assert.equal(findWinningPattern(card, [xPattern], drawn.slice(0, 4), true), null);
});

test('built-in patterns are marked as shared system patterns', () => {
  assert.ok(createBuiltinPatterns(5).every((pattern) => pattern.isSystem === true));
});

test('custom patterns reject duplicate, out-of-range, and free-cell-only winners', () => {
  assert.throws(() => validatePatternGroups([[1, 1]], 5), { code: 'VALIDATION_ERROR' });
  assert.throws(() => validatePatternGroups([[25]], 5), { code: 'VALIDATION_ERROR' });
  assert.throws(() => validatePatternGroups([[12]], 5, true), { code: 'VALIDATION_ERROR' });
  assert.deepEqual(validatePatternGroups([[11, 12]], 5, true), [[11, 12]]);
});
