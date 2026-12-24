import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, drawNumber } from '../src/services/game-service.js';

test('game creation uses configured default rounds when totalRounds is omitted', async () => {
  let createdGame;
  const prisma = {
    event: { findFirst: async () => ({ id: 'event-1', status: 'DRAFT' }) },
    systemSetting: { findMany: async () => [] },
    $transaction: async (operation) => operation({
      game: {
        create: async ({ data }) => {
          createdGame = data;
          return { id: 'game-1', ...data };
        },
      },
      activityLog: { create: async () => {} },
    }),
  };

  await createGame(prisma, { id: 'organizer-1', role: 'ORGANIZER' }, 'event-1', { name: 'Test game' });

  assert.deepEqual(createdGame.rounds.create.map((round) => round.roundNumber), [1, 2, 3]);
});

test('draw automatically marks cards for disconnected players', async () => {
  const markCalls = [];
  const game = {
    id: 'game-1',
    eventId: 'event-1',
    eventSequence: 0,
    status: 'IN_PROGRESS',
    numberMin: 1,
    numberMax: 1,
    allowMultipleWinners: true,
    freeCenter: false,
  };
  const activeRound = {
    id: 'round-1',
    status: 'ACTIVE',
    drawCount: 0,
    patterns: [{ id: 'pattern-1', cellsJson: [[0]] }],
  };
  const tx = {
    game: {
      update: async () => {},
      findUnique: async () => game,
    },
    gameRound: {
      findUnique: async () => activeRound,
      update: async () => {},
      count: async () => 0,
    },
    drawnNumber: {
      findMany: async () => [],
      create: async ({ data }) => ({ ...data, drawnAt: new Date() }),
    },
    bingoCard: {
      findMany: async () => [{
        id: 'card-1',
        playerId: 'player-1',
        numbersJson: [1],
        player: { id: 'player-1', status: 'DISCONNECTED' },
      }],
    },
    playerMark: {
      createMany: async ({ data }) => { markCalls.push(data); },
    },
    winner: {
      findMany: async () => [],
      createMany: async () => {},
    },
    gameEventLog: { create: async () => {} },
  };
  const prisma = {
    gameRound: { findFirst: async () => ({ id: 'round-1', gameId: 'game-1' }) },
    $transaction: async (operation) => operation(tx),
    game: {
      findFirst: async () => ({
        ...game,
        playerCount: 1,
        maxPlayers: 10,
        totalRounds: 1,
        gridSize: 1,
        event: { name: 'Event' },
        rounds: [{
          ...activeRound,
          roundNumber: 1,
          startedAt: new Date(),
          endedAt: null,
          drawCount: 1,
          drawnNumbers: [{ number: 1, sequence: 1, drawnAt: new Date() }],
          winners: [],
        }],
        _count: { players: 1 },
      }),
    },
  };

  await drawNumber(prisma, { id: 'admin-1', role: 'SUPER_ADMIN' }, 'round-1');

  assert.deepEqual(markCalls[0], [{
    playerId: 'player-1',
    cardId: 'card-1',
    roundId: 'round-1',
    cellIndex: 0,
    number: 1,
  }]);
});
