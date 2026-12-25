import { createHash, randomBytes } from 'node:crypto';
import { HttpError } from '../lib/http.js';
import {
  createBingoCard,
  createBuiltinPatterns,
  findWinningPattern,
  selectRandomAvailableNumber,
  validatePatternGroups,
} from './bingo-rules.js';

const gameDetails = {
  event: { select: { id: true, name: true, logoUrl: true, coverUrl: true, location: true, organizerId: true } },
  rounds: {
    orderBy: { roundNumber: 'asc' },
    include: { patterns: true },
  },
  _count: { select: { players: true } },
};

function eventScope(user) {
  return user.role === 'SUPER_ADMIN' ? {} : { organizerId: user.id };
}

function hashPlayerToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function createPublicToken() {
  return randomBytes(32).toString('hex');
}

function normalizeName(name) {
  return name.normalize('NFKC').trim().toLocaleLowerCase('en-US');
}

function assertGridSize(gridSize) {
  if (![3, 4, 5].includes(gridSize)) {
    throw new HttpError(400, 'Grid size must be 3, 4, or 5.', 'VALIDATION_ERROR');
  }
}

function assertGameCanChange(game) {
  if (game.status !== 'DRAFT' || game.playerCount > 0) {
    throw new HttpError(409, 'Game settings are locked after publishing or player registration.', 'CONFLICT');
  }
}

async function getAuthorizedEvent(prisma, user, eventId) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, ...eventScope(user) },
  });
  if (!event) throw new HttpError(404, 'Event not found.', 'NOT_FOUND');
  return event;
}

export async function getDefaultGameSettings(prisma) {
  const records = await prisma.systemSetting.findMany();
  const saved = Object.fromEntries(records.map(({ key, value }) => [key, value]));
  const gridSize = Number(saved.defaultGridSize ?? 5);
  return {
    maxPlayers: Number(saved.defaultMaxPlayers ?? 500),
    totalRounds: Number(saved.defaultRounds ?? 3),
    gridSize,
    numberMin: Number(saved.defaultNumberMin ?? 1),
    numberMax: Number(saved.defaultNumberMax ?? 75),
    freeCenter: gridSize % 2 === 1,
    allowMultipleWinners: true,
    allowMultiplePatterns: true,
    cardMode: 'FIXED_PER_GAME',
    drawingMode: 'MANUAL',
    drawIntervalSeconds: 8,
    soundEnabled: true,
    animationMode: 'CINEMATIC',
    theme: 'PURPLE_ROYAL',
  };
}

export async function getAuthorizedGame(prisma, user, gameId) {
  const game = await prisma.game.findFirst({
    where: { id: gameId, event: eventScope(user) },
    include: gameDetails,
  });
  if (!game) throw new HttpError(404, 'Game not found.', 'NOT_FOUND');
  return game;
}

async function lockGame(tx, gameId) {
  await tx.game.update({
    where: { id: gameId },
    data: { eventSequence: { increment: 1 } },
  });
  return tx.game.findUnique({ where: { id: gameId } });
}

async function persistGameEvent(tx, game, roundId, eventType, payload) {
  await tx.gameEventLog.create({
    data: {
      gameId: game.id,
      roundId,
      eventType,
      sequence: game.eventSequence,
      payloadJson: payload,
    },
  });
  return game.eventSequence;
}

function broadcast(realtime, gameId, event, payload) {
  realtime?.publish?.(gameId, event, payload);
}

export async function listGames(prisma, user, eventId) {
  await getAuthorizedEvent(prisma, user, eventId);
  return prisma.game.findMany({
    where: { eventId },
    orderBy: { createdAt: 'desc' },
    include: {
      rounds: { orderBy: { roundNumber: 'asc' }, include: { patterns: true } },
      _count: { select: { players: true } },
    },
  });
}

export async function createGame(prisma, user, eventId, input) {
  const event = await getAuthorizedEvent(prisma, user, eventId);
  if (['CANCELLED', 'COMPLETED'].includes(event.status)) {
    throw new HttpError(409, 'A game cannot be created for a closed event.', 'CONFLICT');
  }
  const config = { ...(await getDefaultGameSettings(prisma)), ...input };
  assertGridSize(config.gridSize);
  if (config.freeCenter && config.gridSize % 2 === 0) {
    throw new HttpError(400, 'A free center cell requires an odd grid size.', 'VALIDATION_ERROR');
  }
  if (config.numberMax - config.numberMin + 1 < config.gridSize ** 2) {
    throw new HttpError(400, 'The number range is too small for the selected grid.', 'VALIDATION_ERROR');
  }

  return prisma.$transaction(async (tx) => {
    const game = await tx.game.create({
      data: {
        ...config,
        eventId,
        publicToken: createPublicToken(),
        rounds: {
          create: Array.from({ length: config.totalRounds }, (_, index) => ({ roundNumber: index + 1 })),
        },
      },
      include: gameDetails,
    });
    await tx.activityLog.create({
      data: { userId: user.id, eventId, gameId: game.id, action: 'GAME_CREATED', metadataJson: { name: game.name } },
    });
    return game;
  });
}

export async function updateGame(prisma, user, gameId, input) {
  const existing = await getAuthorizedGame(prisma, user, gameId);
  assertGameCanChange(existing);
  const gridSize = input.gridSize ?? existing.gridSize;
  const freeCenter = input.freeCenter ?? existing.freeCenter;
  const numberMin = input.numberMin ?? existing.numberMin;
  const numberMax = input.numberMax ?? existing.numberMax;
  assertGridSize(gridSize);
  if (freeCenter && gridSize % 2 === 0) {
    throw new HttpError(400, 'A free center cell requires an odd grid size.', 'VALIDATION_ERROR');
  }
  if (numberMax - numberMin + 1 < gridSize ** 2) {
    throw new HttpError(400, 'The number range is too small for the selected grid.', 'VALIDATION_ERROR');
  }
  return prisma.$transaction(async (tx) => {
    if (input.totalRounds !== undefined && input.totalRounds < existing.totalRounds) {
      await tx.gameRound.deleteMany({
        where: { gameId, roundNumber: { gt: input.totalRounds }, status: 'WAITING' },
      });
    }
    if (input.gridSize !== undefined && input.gridSize !== existing.gridSize) {
      for (const round of existing.rounds) {
        await tx.gameRound.update({ where: { id: round.id }, data: { patterns: { set: [] } } });
      }
    }
    const game = await tx.game.update({
      where: { id: gameId },
      data: {
        ...input,
        ...(input.totalRounds !== undefined && input.totalRounds !== existing.totalRounds
          && input.totalRounds > existing.totalRounds
          ? { rounds: { create: Array.from({ length: input.totalRounds - existing.totalRounds }, (_, index) => ({ roundNumber: existing.totalRounds + index + 1 })) } }
          : {}),
      },
      include: gameDetails,
    });
    await tx.activityLog.create({
      data: { userId: user.id, eventId: game.eventId, gameId, action: 'GAME_UPDATED', metadataJson: input },
    });
    return game;
  });
}

export async function publishGame(prisma, user, gameId, realtime) {
  const existing = await getAuthorizedGame(prisma, user, gameId);
  if (existing.status !== 'DRAFT') {
    throw new HttpError(409, 'Only a draft game can be published.', 'CONFLICT');
  }
  if (existing.rounds.length !== existing.totalRounds || existing.rounds.some((round) => round.patterns.length === 0)) {
    throw new HttpError(409, 'Configure at least one winning pattern for every round before publishing.', 'ROUND_PATTERN_REQUIRED');
  }
  const result = await prisma.$transaction(async (tx) => {
    const game = await lockGame(tx, gameId);
    if (game.status !== 'DRAFT') throw new HttpError(409, 'This game was already published.', 'CONFLICT');
    const updated = await tx.game.update({
      where: { id: gameId },
      data: { status: 'REGISTRATION_OPEN' },
      include: gameDetails,
    });
    const sequence = await persistGameEvent(tx, game, null, 'game:published', { status: 'REGISTRATION_OPEN' });
    await tx.activityLog.create({
      data: { userId: user.id, eventId: game.eventId, gameId, action: 'GAME_PUBLISHED' },
    });
    return { game: updated, sequence };
  });
  broadcast(realtime, gameId, 'game:state', await getPublicGameState(prisma, gameId));
  return result.game;
}

export async function closeRegistration(prisma, user, gameId, realtime) {
  const existing = await getAuthorizedGame(prisma, user, gameId);
  if (existing.status !== 'REGISTRATION_OPEN') {
    throw new HttpError(409, 'Registration is not currently open.', 'CONFLICT');
  }
  const result = await prisma.$transaction(async (tx) => {
    const game = await lockGame(tx, gameId);
    if (game.status !== 'REGISTRATION_OPEN') throw new HttpError(409, 'Registration is not currently open.', 'CONFLICT');
    const updated = await tx.game.update({ where: { id: gameId }, data: { status: 'REGISTRATION_CLOSED' } });
    await persistGameEvent(tx, game, null, 'game:registration-closed', { playerCount: game.playerCount });
    await tx.activityLog.create({
      data: { userId: user.id, eventId: game.eventId, gameId, action: 'REGISTRATION_CLOSED' },
    });
    return updated;
  });
  broadcast(realtime, gameId, 'game:state', await getPublicGameState(prisma, gameId));
  return result;
}

export async function regeneratePublicToken(prisma, user, gameId) {
  const game = await getAuthorizedGame(prisma, user, gameId);
  if (game.status !== 'DRAFT' || game.playerCount > 0) {
    throw new HttpError(409, 'The join link cannot be changed after registration opens.', 'CONFLICT');
  }
  const publicToken = createPublicToken();
  return prisma.$transaction(async (tx) => {
    const updated = await tx.game.update({ where: { id: gameId }, data: { publicToken } });
    await tx.activityLog.create({
      data: { userId: user.id, eventId: game.eventId, gameId, action: 'JOIN_TOKEN_REGENERATED' },
    });
    return updated;
  });
}

export async function ensureBuiltinPatterns(prisma, gridSize) {
  assertGridSize(gridSize);
  const definitions = createBuiltinPatterns(gridSize);
  for (const pattern of definitions) {
    await prisma.bingoPattern.upsert({
      where: { systemKey: pattern.systemKey },
      create: pattern,
      update: { gameId: null, isSystem: true },
    });
  }
  return prisma.bingoPattern.findMany({
    where: { gridSize, OR: [{ isSystem: true }, { gameId: null }] },
    orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
  });
}

export async function listGamePatterns(prisma, user, gameId) {
  const game = await getAuthorizedGame(prisma, user, gameId);
  const defaults = await ensureBuiltinPatterns(prisma, game.gridSize);
  const custom = await prisma.bingoPattern.findMany({
    where: { gameId, gridSize: game.gridSize },
    orderBy: { name: 'asc' },
  });
  return [...defaults, ...custom];
}

export async function createCustomPattern(prisma, user, gameId, input) {
  const game = await getAuthorizedGame(prisma, user, gameId);
  validatePatternGroups([input.cells], game.gridSize, game.freeCenter);
  return prisma.bingoPattern.create({
    data: {
      gameId,
      name: input.name,
      description: input.description ?? null,
      gridSize: game.gridSize,
      patternType: 'CUSTOM',
      cellsJson: [input.cells],
    },
  });
}

export async function updateCustomPattern(prisma, user, patternId, input) {
  const pattern = await prisma.bingoPattern.findFirst({
    where: { id: patternId, game: { event: eventScope(user) }, isSystem: false },
    include: { rounds: true, game: true },
  });
  if (!pattern) throw new HttpError(404, 'Custom pattern not found.', 'NOT_FOUND');
  if (pattern.rounds.length > 0) {
    throw new HttpError(409, 'A pattern assigned to a round cannot be changed.', 'CONFLICT');
  }
  if (input.cells) validatePatternGroups([input.cells], pattern.gridSize, pattern.game.freeCenter);
  return prisma.bingoPattern.update({
    where: { id: patternId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.cells !== undefined ? { cellsJson: [input.cells] } : {}),
    },
  });
}

export async function deleteCustomPattern(prisma, user, patternId) {
  const pattern = await prisma.bingoPattern.findFirst({
    where: { id: patternId, game: { event: eventScope(user) }, isSystem: false },
    include: { rounds: true, game: true },
  });
  if (!pattern) throw new HttpError(404, 'Custom pattern not found.', 'NOT_FOUND');
  if (pattern.rounds.length > 0 || await prisma.winner.count({ where: { patternId } }) > 0) {
    throw new HttpError(409, 'A pattern in use by a round or winner cannot be deleted.', 'CONFLICT');
  }
  await prisma.bingoPattern.delete({ where: { id: patternId } });
}

export async function createRound(prisma, user, gameId) {
  const game = await getAuthorizedGame(prisma, user, gameId);
  assertGameCanChange(game);
  if (game.totalRounds >= 10) {
    throw new HttpError(409, 'A game can contain up to 10 rounds.', 'ROUND_LIMIT_REACHED');
  }
  return prisma.$transaction(async (tx) => {
    const changed = await tx.game.updateMany({
      where: { id: gameId, status: 'DRAFT', playerCount: 0, totalRounds: { lt: 10 } },
      data: { totalRounds: { increment: 1 } },
    });
    if (changed.count !== 1) throw new HttpError(409, 'This game can no longer add rounds.', 'CONFLICT');
    const updated = await tx.game.findUnique({ where: { id: gameId }, select: { totalRounds: true } });
    return tx.gameRound.create({
      data: { gameId, roundNumber: updated.totalRounds },
      include: { patterns: true },
    });
  });
}

export async function updateRoundPatterns(prisma, user, roundId, patternIds) {
  const round = await prisma.gameRound.findFirst({
    where: { id: roundId, game: { event: eventScope(user) } },
    include: { game: true, patterns: true },
  });
  if (!round) throw new HttpError(404, 'Round not found.', 'NOT_FOUND');
  if (round.status !== 'WAITING' || round.game.playerCount > 0 || round.game.status !== 'DRAFT') {
    throw new HttpError(409, 'Round patterns are locked after publishing or registration.', 'CONFLICT');
  }
  if (patternIds.length === 0) {
    throw new HttpError(400, 'Select a valid number of patterns for this game.', 'VALIDATION_ERROR');
  }
  const patterns = await prisma.bingoPattern.findMany({
    where: {
      id: { in: patternIds },
      gridSize: round.game.gridSize,
      OR: [{ isSystem: true, gameId: null }, { gameId: round.gameId }],
    },
  });
  if (patterns.length !== new Set(patternIds).size) {
    throw new HttpError(400, 'One or more patterns are invalid for this game.', 'VALIDATION_ERROR');
  }
  return prisma.gameRound.update({
    where: { id: roundId },
    data: { patterns: { set: patternIds.map((id) => ({ id })) } },
    include: { patterns: true },
  });
}

export async function getPublicJoinInfo(prisma, token) {
  const game = await prisma.game.findUnique({
    where: { publicToken: token },
    include: { event: { select: { name: true, description: true, logoUrl: true, coverUrl: true, location: true, eventDate: true } } },
  });
  if (!game) throw new HttpError(404, 'Game not found.', 'NOT_FOUND');
  if (game.status === 'DRAFT') {
    throw new HttpError(409, 'Game registration is not open yet.', 'GAME_NOT_OPEN');
  }
  return {
    id: game.id,
    name: game.name,
    status: game.status,
    maxPlayers: game.maxPlayers,
    playerCount: game.playerCount,
    remainingSeats: Math.max(0, game.maxPlayers - game.playerCount),
    gridSize: game.gridSize,
    event: game.event,
  };
}

async function recordEvent(tx, game, roundId, type, payload) {
  const sequence = await persistGameEvent(tx, game, roundId, type, payload);
  return { id: game.id, sequence, type, payload };
}

export async function joinGame(prisma, token, displayName, realtime) {
  const gameLookup = await prisma.game.findUnique({ where: { publicToken: token } });
  if (!gameLookup) throw new HttpError(404, 'Game not found.', 'NOT_FOUND');
  const name = displayName.normalize('NFKC').trim();
  const normalizedName = normalizeName(name);
  const playerToken = randomBytes(32).toString('base64url');
  const rounds = await prisma.gameRound.findMany({
    where: { gameId: gameLookup.id },
    orderBy: { roundNumber: 'asc' },
  });
  if (rounds.length !== gameLookup.totalRounds) {
    throw new HttpError(409, 'This game is not ready for registration.', 'CONFLICT');
  }

  const result = await prisma.$transaction(async (tx) => {
    const game = await lockGame(tx, gameLookup.id);
    if (game.status !== 'REGISTRATION_OPEN') {
      throw new HttpError(409, 'Registration for this game is closed.', 'REGISTRATION_CLOSED');
    }
    if (game.playerCount >= game.maxPlayers) {
      throw new HttpError(409, 'This game has reached its player limit.', 'PLAYER_LIMIT_REACHED');
    }
    const player = await tx.player.create({
      data: {
        gameId: game.id,
        displayName: name,
        normalizedName,
        sessionTokenHash: hashPlayerToken(playerToken),
      },
    });
    const assignedCard = createBingoCard({
      gridSize: game.gridSize,
      numberMin: game.numberMin,
      numberMax: game.numberMax,
      freeCenter: game.freeCenter,
    });
    const createdCards = [];
    for (const round of rounds) {
      const lastCard = await tx.bingoCard.findFirst({
        where: { roundId: round.id },
        orderBy: { cardNumber: 'desc' },
        select: { cardNumber: true },
      });
      const numbers = game.cardMode === 'FIXED_PER_GAME'
        ? assignedCard
        : createBingoCard({
          gridSize: game.gridSize,
          numberMin: game.numberMin,
          numberMax: game.numberMax,
          freeCenter: game.freeCenter,
        });
      const card = await tx.bingoCard.create({
        data: {
          playerId: player.id,
          gameId: game.id,
          roundId: round.id,
          cardNumber: (lastCard?.cardNumber ?? 0) + 1,
          gridSize: game.gridSize,
          numbersJson: numbers,
        },
      });
      if (game.freeCenter) {
        await tx.playerMark.create({
          data: {
            playerId: player.id,
            cardId: card.id,
            roundId: round.id,
            cellIndex: Math.floor(game.gridSize * game.gridSize / 2),
            number: 0,
          },
        });
      }
      createdCards.push(card);
    }
    await tx.game.update({ where: { id: game.id }, data: { playerCount: { increment: 1 } } });
    const updatedGame = { ...game, eventSequence: game.eventSequence };
    const event = await recordEvent(tx, updatedGame, null, 'player:joined', { playerCount: game.playerCount + 1 });
    return { player, cards: createdCards, event, playerCount: game.playerCount + 1 };
  }, { isolationLevel: 'Serializable' });

  broadcast(realtime, gameLookup.id, 'player:joined', {
    playerCount: result.playerCount,
    player: { id: result.player.id, displayName: result.player.displayName },
  });
  broadcast(realtime, gameLookup.id, 'player:count-updated', { playerCount: result.playerCount });
  broadcast(realtime, gameLookup.id, 'game:state', await getPublicGameState(prisma, gameLookup.id));
  return {
    player: { id: result.player.id, gameId: gameLookup.id, displayName: result.player.displayName },
    playerToken,
    cards: result.cards.map((card) => ({
      id: card.id,
      roundId: card.roundId,
      cardNumber: card.cardNumber,
      gridSize: card.gridSize,
      numbers: card.numbersJson,
    })),
  };
}

export async function getAuthorizedPlayer(prisma, token) {
  if (!token) throw new HttpError(401, 'Player authentication is required.', 'UNAUTHENTICATED');
  const player = await prisma.player.findFirst({
    where: { sessionTokenHash: hashPlayerToken(token), status: { not: 'REMOVED' } },
    include: { game: true },
  });
  if (!player) throw new HttpError(401, 'Player session is invalid or expired.', 'UNAUTHENTICATED');
  await prisma.player.update({ where: { id: player.id }, data: { lastSeenAt: new Date(), status: 'ACTIVE' } });
  return player;
}

export async function getPlayerGameState(prisma, playerId, gameId) {
  const [player, game] = await Promise.all([
    prisma.player.findFirst({
      where: { id: playerId, gameId, status: { not: 'REMOVED' } },
      select: { id: true, displayName: true, status: true, joinedAt: true },
    }),
    prisma.game.findFirst({
      where: { id: gameId, status: { not: 'DRAFT' } },
      include: {
        event: { select: { name: true, logoUrl: true, coverUrl: true } },
        rounds: {
          orderBy: { roundNumber: 'asc' },
          include: {
            patterns: true,
            drawnNumbers: { orderBy: { sequence: 'desc' }, take: 12 },
            winners: { include: { player: { select: { id: true, displayName: true } } } },
          },
        },
      },
    }),
  ]);
  if (!player || !game) throw new HttpError(404, 'Player game not found.', 'NOT_FOUND');
  const activeRound = game.rounds.find((round) => ['ACTIVE', 'PAUSED'].includes(round.status))
    ?? game.rounds.find((round) => round.status === 'WAITING')
    ?? game.rounds[game.rounds.length - 1];
  const card = activeRound
    ? await prisma.bingoCard.findFirst({
      where: { playerId, roundId: activeRound.id },
      include: { marks: { select: { cellIndex: true, number: true } } },
    })
    : null;
  return { player, game: formatPublicGame(game), activeRoundId: activeRound?.id ?? null, card };
}

export async function getPublicGameState(prisma, gameId) {
  const game = await prisma.game.findFirst({
    where: { id: gameId, status: { not: 'DRAFT' } },
    include: {
      event: { select: { name: true, logoUrl: true, coverUrl: true, location: true, eventDate: true } },
      rounds: {
        orderBy: { roundNumber: 'asc' },
        include: {
          patterns: true,
          drawnNumbers: { orderBy: { sequence: 'desc' }, take: 20 },
          winners: {
            orderBy: { verifiedAt: 'asc' },
            include: {
              player: { select: { id: true, displayName: true } },
              card: { select: { numbersJson: true, cardNumber: true } },
              pattern: { select: { name: true, cellsJson: true } },
            },
          },
        },
      },
      _count: { select: { players: true } },
    },
  });
  if (!game) throw new HttpError(404, 'Game not found.', 'NOT_FOUND');
  return formatPublicGame(game);
}

function formatPublicGame(game) {
  return {
    id: game.id,
    name: game.name,
    status: game.status,
    playerCount: game.playerCount ?? game._count?.players ?? 0,
    maxPlayers: game.maxPlayers,
    totalRounds: game.totalRounds,
    gridSize: game.gridSize,
    numberMin: game.numberMin,
    numberMax: game.numberMax,
    freeCenter: game.freeCenter,
    theme: game.theme,
    soundEnabled: game.soundEnabled,
    event: game.event,
    rounds: game.rounds.map((round) => ({
      id: round.id,
      roundNumber: round.roundNumber,
      status: round.status,
      startedAt: round.startedAt,
      endedAt: round.endedAt,
      drawCount: round.drawCount,
      patterns: round.patterns.map((pattern) => ({
        id: pattern.id,
        name: pattern.name,
        patternType: pattern.patternType,
        cells: pattern.cellsJson,
      })),
      drawnNumbers: round.drawnNumbers,
      winners: round.winners.map((winner) => ({
        id: winner.id,
        player: winner.player,
        card: winner.card,
        pattern: winner.pattern,
        winningCells: winner.winningCellsJson,
        drawSequence: winner.drawSequence,
        verifiedAt: winner.verifiedAt,
      })),
    })),
  };
}

export async function startRound(prisma, user, roundId, realtime) {
  const existing = await prisma.gameRound.findFirst({
    where: { id: roundId, game: { event: eventScope(user) } },
    include: { game: true, patterns: true },
  });
  if (!existing) throw new HttpError(404, 'Round not found.', 'NOT_FOUND');
  const result = await prisma.$transaction(async (tx) => {
    const game = await lockGame(tx, existing.gameId);
    const currentRound = await tx.gameRound.findUnique({
      where: { id: roundId },
      include: { patterns: true },
    });
    if (!['REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'IN_PROGRESS'].includes(game.status)) {
      throw new HttpError(409, 'This game cannot start a round in its current state.', 'CONFLICT');
    }
    if (currentRound.status !== 'WAITING' || currentRound.patterns.length === 0) {
      throw new HttpError(409, 'The round is not ready to start.', 'ROUND_PATTERN_REQUIRED');
    }
    const activeRound = await tx.gameRound.findFirst({
      where: { gameId: game.id, status: { in: ['ACTIVE', 'PAUSED'] }, id: { not: roundId } },
    });
    if (activeRound) throw new HttpError(409, 'End the current round before starting another.', 'ROUND_ALREADY_ACTIVE');
    const earlierRound = await tx.gameRound.findFirst({
      where: {
        gameId: game.id,
        roundNumber: { lt: currentRound.roundNumber },
        status: { not: 'COMPLETED' },
      },
      select: { id: true },
    });
    if (earlierRound) throw new HttpError(409, 'Complete earlier rounds before starting this one.', 'ROUND_OUT_OF_ORDER');
    const round = await tx.gameRound.update({
      where: { id: roundId },
      data: { status: 'ACTIVE', startedAt: new Date() },
      include: { patterns: true },
    });
    await tx.game.update({
      where: { id: game.id },
      data: { status: 'IN_PROGRESS' },
    });
    const sequence = await persistGameEvent(tx, game, roundId, 'round:started', { roundNumber: round.roundNumber });
    await tx.activityLog.create({
      data: { userId: user.id, eventId: game.eventId, gameId: game.id, action: 'ROUND_STARTED', metadataJson: { roundId } },
    });
    return { round, sequence };
  });
  broadcast(realtime, existing.gameId, 'round:started', { roundId, roundNumber: result.round.roundNumber, sequence: result.sequence });
  broadcast(realtime, existing.gameId, 'game:state', await getPublicGameState(prisma, existing.gameId));
  return result.round;
}

export async function pauseRound(prisma, user, roundId, realtime) {
  const round = await prisma.gameRound.findFirst({
    where: { id: roundId, game: { event: eventScope(user) } },
    include: { game: true },
  });
  if (!round) throw new HttpError(404, 'Round not found.', 'NOT_FOUND');
  if (round.status !== 'ACTIVE') throw new HttpError(409, 'Only an active round can be paused.', 'CONFLICT');
  const result = await prisma.$transaction(async (tx) => {
    const game = await lockGame(tx, round.gameId);
    const currentRound = await tx.gameRound.findUnique({ where: { id: roundId } });
    if (currentRound.status !== 'ACTIVE') throw new HttpError(409, 'Only an active round can be paused.', 'CONFLICT');
    const updatedRound = await tx.gameRound.update({ where: { id: roundId }, data: { status: 'PAUSED' } });
    await tx.game.update({ where: { id: game.id }, data: { status: 'PAUSED' } });
    const sequence = await persistGameEvent(tx, game, roundId, 'round:paused', {});
    return { updatedRound, sequence };
  });
  broadcast(realtime, round.gameId, 'round:paused', { roundId, sequence: result.sequence });
  broadcast(realtime, round.gameId, 'game:state', await getPublicGameState(prisma, round.gameId));
  return result.updatedRound;
}

export async function resumeRound(prisma, user, roundId, realtime) {
  const round = await prisma.gameRound.findFirst({
    where: { id: roundId, game: { event: eventScope(user) } },
    include: { game: true },
  });
  if (!round) throw new HttpError(404, 'Round not found.', 'NOT_FOUND');
  if (round.status !== 'PAUSED') throw new HttpError(409, 'Only a paused round can be resumed.', 'CONFLICT');
  const result = await prisma.$transaction(async (tx) => {
    const game = await lockGame(tx, round.gameId);
    const currentRound = await tx.gameRound.findUnique({ where: { id: roundId } });
    if (currentRound.status !== 'PAUSED') throw new HttpError(409, 'Only a paused round can be resumed.', 'CONFLICT');
    const updatedRound = await tx.gameRound.update({ where: { id: roundId }, data: { status: 'ACTIVE' } });
    await tx.game.update({ where: { id: game.id }, data: { status: 'IN_PROGRESS' } });
    const sequence = await persistGameEvent(tx, game, roundId, 'round:resumed', {});
    return { updatedRound, sequence };
  });
  broadcast(realtime, round.gameId, 'round:resumed', { roundId, sequence: result.sequence });
  broadcast(realtime, round.gameId, 'game:state', await getPublicGameState(prisma, round.gameId));
  return result.updatedRound;
}

export async function drawNumber(prisma, user, roundId, realtime) {
  const existing = await prisma.gameRound.findFirst({
    where: { id: roundId, game: { event: eventScope(user) } },
    select: { id: true, gameId: true },
  });
  if (!existing) throw new HttpError(404, 'Round not found.', 'NOT_FOUND');
  const result = await prisma.$transaction(async (tx) => {
    const game = await lockGame(tx, existing.gameId);
    const round = await tx.gameRound.findUnique({
      where: { id: roundId },
      include: { patterns: true },
    });
    if (game.status !== 'IN_PROGRESS' || round.status !== 'ACTIVE') {
      throw new HttpError(409, 'Numbers can only be drawn in an active round.', 'ROUND_NOT_ACTIVE');
    }
    const previousDraws = await tx.drawnNumber.findMany({
      where: { roundId },
      select: { number: true },
    });
    const number = selectRandomAvailableNumber(game.numberMin, game.numberMax, previousDraws.map((draw) => draw.number));
    const drawSequence = round.drawCount + 1;
    const draw = await tx.drawnNumber.create({
      data: { roundId, number, sequence: drawSequence, drawnBy: user.id },
    });
    await tx.gameRound.update({ where: { id: roundId }, data: { drawCount: { increment: 1 } } });

    const cards = await tx.bingoCard.findMany({
      where: { roundId, player: { status: { not: 'REMOVED' } } },
      include: { player: { select: { id: true } } },
    });
    const marks = [];
    for (const card of cards) {
      const cardNumbers = card.numbersJson;
      cardNumbers.forEach((value, cellIndex) => {
        if (value === number) {
          marks.push({ playerId: card.playerId, cardId: card.id, roundId, cellIndex, number });
        }
      });
    }
    if (marks.length > 0) await tx.playerMark.createMany({ data: marks, skipDuplicates: true });

    const allDrawn = new Set([...previousDraws.map((drawn) => drawn.number), number]);
    const currentWinners = await tx.winner.findMany({ where: { roundId }, select: { playerId: true } });
    const winningPlayerIds = new Set(currentWinners.map((winner) => winner.playerId));
    const winners = [];
    for (const card of cards) {
      if (winningPlayerIds.has(card.playerId)) continue;
      const winning = findWinningPattern(card.numbersJson, round.patterns, allDrawn, game.freeCenter);
      if (!winning) continue;
      winners.push({
        roundId,
        playerId: card.playerId,
        cardId: card.id,
        patternId: winning.pattern.id,
        winningCellsJson: winning.winningCells,
        drawSequence,
      });
      winningPlayerIds.add(card.playerId);
    }
    if (!game.allowMultipleWinners && winners.length > 1) winners.splice(1);
    if (winners.length > 0) await tx.winner.createMany({ data: winners, skipDuplicates: true });
    const event = await recordEvent(tx, game, roundId, 'number:drawn', {
      number,
      sequence: drawSequence,
      winnerCount: winners.length,
    });

    const remaining = game.numberMax - game.numberMin + 1 - drawSequence;
    let completedRound = null;
    if (remaining === 0 || (winners.length > 0 && !game.allowMultipleWinners)) {
      completedRound = await tx.gameRound.update({
        where: { id: roundId },
        data: { status: 'COMPLETED', endedAt: new Date() },
      });
      const waiting = await tx.gameRound.count({
        where: { gameId: game.id, status: 'WAITING', id: { not: roundId } },
      });
      await tx.game.update({
        where: { id: game.id },
        data: { status: waiting > 0 ? 'REGISTRATION_CLOSED' : 'COMPLETED' },
      });
    }
    return { draw, winners, event, completedRound };
  }, { isolationLevel: 'Serializable' });

  broadcast(realtime, existing.gameId, 'number:drawn', {
    roundId,
    number: result.draw.number,
    sequence: result.draw.sequence,
    drawnAt: result.draw.drawnAt,
  });
  if (result.winners.length > 0) {
    broadcast(realtime, existing.gameId, 'winner:revealed', { roundId, winners: result.winners.map((winner) => winner.playerId) });
  }
  if (result.completedRound) broadcast(realtime, existing.gameId, 'round:ended', { roundId });
  broadcast(realtime, existing.gameId, 'game:state', await getPublicGameState(prisma, existing.gameId));
  return result;
}

export async function endRound(prisma, user, roundId, realtime) {
  const existing = await prisma.gameRound.findFirst({
    where: { id: roundId, game: { event: eventScope(user) } },
    include: { game: true },
  });
  if (!existing) throw new HttpError(404, 'Round not found.', 'NOT_FOUND');
  if (!['ACTIVE', 'PAUSED'].includes(existing.status)) throw new HttpError(409, 'This round is not active.', 'CONFLICT');
  const result = await prisma.$transaction(async (tx) => {
    const game = await lockGame(tx, existing.gameId);
    const currentRound = await tx.gameRound.findUnique({ where: { id: roundId } });
    if (!['ACTIVE', 'PAUSED'].includes(currentRound.status)) {
      throw new HttpError(409, 'This round is not active.', 'CONFLICT');
    }
    const round = await tx.gameRound.update({
      where: { id: roundId },
      data: { status: 'COMPLETED', endedAt: new Date() },
    });
    const waiting = await tx.gameRound.count({ where: { gameId: game.id, status: 'WAITING' } });
    const gameStatus = waiting > 0 ? 'REGISTRATION_CLOSED' : 'COMPLETED';
    await tx.game.update({ where: { id: game.id }, data: { status: gameStatus } });
    const sequence = await persistGameEvent(tx, game, roundId, 'round:ended', { roundNumber: round.roundNumber });
    await tx.activityLog.create({
      data: { userId: user.id, eventId: game.eventId, gameId: game.id, action: 'ROUND_ENDED', metadataJson: { roundId } },
    });
    return { round, sequence };
  });
  broadcast(realtime, existing.gameId, 'round:ended', { roundId, sequence: result.sequence });
  broadcast(realtime, existing.gameId, 'game:state', await getPublicGameState(prisma, existing.gameId));
  return result.round;
}

export async function resetRound(prisma, user, roundId, confirmation, realtime) {
  if (confirmation !== true) throw new HttpError(400, 'Explicit confirmation is required to reset a round.', 'CONFIRMATION_REQUIRED');
  const existing = await prisma.gameRound.findFirst({
    where: { id: roundId, game: { event: eventScope(user) } },
    include: { game: true },
  });
  if (!existing) throw new HttpError(404, 'Round not found.', 'NOT_FOUND');
  const result = await prisma.$transaction(async (tx) => {
    const game = await lockGame(tx, existing.gameId);
    const previousWinners = await tx.winner.findMany({
      where: { roundId },
      include: { player: { select: { displayName: true } }, pattern: { select: { name: true } } },
    });
    await tx.winner.deleteMany({ where: { roundId } });
    await tx.playerMark.deleteMany({ where: { roundId } });
    await tx.drawnNumber.deleteMany({ where: { roundId } });
    if (game.freeCenter) {
      const cards = await tx.bingoCard.findMany({ where: { roundId }, select: { id: true, playerId: true } });
      if (cards.length > 0) {
        await tx.playerMark.createMany({
          data: cards.map((card) => ({
            playerId: card.playerId,
            cardId: card.id,
            roundId,
            cellIndex: Math.floor(game.gridSize * game.gridSize / 2),
            number: 0,
          })),
        });
      }
    }
    const round = await tx.gameRound.update({
      where: { id: roundId },
      data: { status: 'WAITING', drawCount: 0, startedAt: null, endedAt: null },
    });
    await tx.game.update({ where: { id: game.id }, data: { status: 'REGISTRATION_CLOSED' } });
    await tx.activityLog.create({
      data: {
        userId: user.id,
        eventId: game.eventId,
        gameId: game.id,
        action: 'ROUND_RESET',
        metadataJson: {
          roundId,
          removedDraws: existing.drawCount,
          previousStatus: existing.status,
          archivedWinners: previousWinners.map((winner) => ({
            displayName: winner.player.displayName,
            pattern: winner.pattern.name,
            drawSequence: winner.drawSequence,
            verifiedAt: winner.verifiedAt.toISOString(),
          })),
        },
      },
    });
    await persistGameEvent(tx, game, roundId, 'round:reset', { roundNumber: round.roundNumber });
    return round;
  });
  broadcast(realtime, existing.gameId, 'game:state', await getPublicGameState(prisma, existing.gameId));
  return result;
}

export async function claimBingo(prisma, playerId, roundId, realtime) {
  const player = await prisma.player.findUnique({ where: { id: playerId } });
  if (!player || player.status === 'REMOVED') throw new HttpError(404, 'Player not found.', 'NOT_FOUND');
  const round = await prisma.gameRound.findFirst({
    where: { id: roundId, gameId: player.gameId },
    include: {
      game: true,
      patterns: true,
      drawnNumbers: { select: { number: true } },
      cards: { where: { playerId } },
    },
  });
  if (!round) throw new HttpError(404, 'Round not found.', 'NOT_FOUND');
  if (round.status !== 'ACTIVE') throw new HttpError(409, 'Bingo claims are only accepted during an active round.', 'ROUND_NOT_ACTIVE');
  if (round.cards.length === 0) throw new HttpError(404, 'Player card not found.', 'NOT_FOUND');
  const winning = findWinningPattern(
    round.cards[0].numbersJson,
    round.patterns,
    round.drawnNumbers.map((draw) => draw.number),
    round.game.freeCenter,
  );
  if (!winning) throw new HttpError(422, 'The card does not match a winning pattern yet.', 'INVALID_BINGO_CLAIM');

  const result = await prisma.$transaction(async (tx) => {
    const game = await lockGame(tx, player.gameId);
    const currentRound = await tx.gameRound.findFirst({
      where: { id: roundId, gameId: player.gameId },
      include: { patterns: true, drawnNumbers: { select: { number: true } } },
    });
    if (currentRound.status !== 'ACTIVE') {
      throw new HttpError(409, 'Bingo claims are only accepted during an active round.', 'ROUND_NOT_ACTIVE');
    }
    const currentWinning = findWinningPattern(
      round.cards[0].numbersJson,
      currentRound.patterns,
      currentRound.drawnNumbers.map((draw) => draw.number),
      game.freeCenter,
    );
    if (!currentWinning) throw new HttpError(422, 'The card does not match a winning pattern yet.', 'INVALID_BINGO_CLAIM');
    const existing = await tx.winner.findUnique({
      where: { roundId_playerId: { roundId, playerId } },
      include: { pattern: true },
    });
    if (existing) return existing;
    const winner = await tx.winner.create({
      data: {
        roundId,
        playerId,
        cardId: round.cards[0].id,
        patternId: currentWinning.pattern.id,
        winningCellsJson: currentWinning.winningCells,
        drawSequence: currentRound.drawCount,
      },
      include: { pattern: true },
    });
    await persistGameEvent(tx, game, roundId, 'bingo:verified', { playerId, winnerId: winner.id });
    return winner;
  }, { isolationLevel: 'Serializable' });
  broadcast(realtime, player.gameId, 'winner:revealed', { roundId, playerId, winnerId: result.id });
  broadcast(realtime, player.gameId, 'game:state', await getPublicGameState(prisma, player.gameId));
  return result;
}

export async function listGamePlayers(prisma, user, gameId, search = '') {
  await getAuthorizedGame(prisma, user, gameId);
  return prisma.player.findMany({
    where: {
      gameId,
      ...(search ? { displayName: { contains: search } } : {}),
    },
    select: {
      id: true,
      displayName: true,
      status: true,
      joinedAt: true,
      lastSeenAt: true,
      cards: { select: { id: true, cardNumber: true, roundId: true } },
      winners: { select: { id: true, roundId: true, verifiedAt: true } },
    },
    orderBy: { joinedAt: 'desc' },
  });
}

export async function removePlayer(prisma, user, playerId, realtime) {
  const player = await prisma.player.findFirst({
    where: { id: playerId, game: { event: eventScope(user) } },
    include: { game: true },
  });
  if (!player) throw new HttpError(404, 'Player not found.', 'NOT_FOUND');
  if (player.game.status !== 'REGISTRATION_OPEN') {
    throw new HttpError(409, 'Players can only be removed before a game starts.', 'CONFLICT');
  }
  if (player.status === 'REMOVED') return player;
  const updated = await prisma.$transaction(async (tx) => {
    const game = await lockGame(tx, player.gameId);
    const result = await tx.player.update({ where: { id: playerId }, data: { status: 'REMOVED' } });
    await tx.game.update({ where: { id: game.id }, data: { playerCount: { decrement: 1 } } });
    await tx.activityLog.create({
      data: {
        userId: user.id,
        eventId: game.eventId,
        gameId: game.id,
        playerId,
        action: 'PLAYER_REMOVED',
      },
    });
    return result;
  });
  realtime?.disconnectPlayer?.(player.gameId, playerId);
  const state = await getPublicGameState(prisma, player.gameId);
  broadcast(realtime, player.gameId, 'player:count-updated', { playerCount: state.playerCount });
  broadcast(realtime, player.gameId, 'game:state', state);
  return updated;
}

export async function getGameWinners(prisma, user, gameId) {
  await getAuthorizedGame(prisma, user, gameId);
  return prisma.winner.findMany({
    where: { round: { gameId } },
    orderBy: [{ round: { roundNumber: 'asc' } }, { verifiedAt: 'asc' }],
    include: {
      player: { select: { id: true, displayName: true } },
      card: { select: { cardNumber: true, numbersJson: true } },
      pattern: { select: { name: true, cellsJson: true } },
      round: { select: { id: true, roundNumber: true, drawCount: true } },
    },
  });
}

export async function getGameOverview(prisma, user) {
  const eventsWhere = eventScope(user);
  const gamesWhere = { event: eventsWhere };
  const [totalEvents, activeGames, completedEvents, players, winners, recentActivity] = await Promise.all([
    prisma.event.count({ where: eventsWhere }),
    prisma.game.count({ where: { ...gamesWhere, status: { in: ['REGISTRATION_OPEN', 'IN_PROGRESS', 'PAUSED'] } } }),
    prisma.event.count({ where: { ...eventsWhere, status: 'COMPLETED' } }),
    prisma.player.count({ where: { game: gamesWhere, status: { not: 'REMOVED' } } }),
    prisma.winner.count({ where: { round: { game: gamesWhere } } }),
    prisma.activityLog.findMany({
      where: { event: eventsWhere },
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: { id: true, action: true, metadataJson: true, createdAt: true, event: { select: { name: true } } },
    }),
  ]);
  return { totalEvents, activeGames, completedEvents, players, winners, recentActivity };
}

export async function exportGameWinnersCsv(prisma, user, gameId) {
  const game = await getAuthorizedGame(prisma, user, gameId);
  const winners = await getGameWinners(prisma, user, gameId);
  const escape = (value) => {
    const text = String(value ?? '');
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const rows = [
    ['Player', 'Player ID', 'Round', 'Card', 'Pattern', 'Draw Count', 'Verified At'],
    ...winners.map((winner) => [
      winner.player.displayName,
      winner.player.id,
      winner.round.roundNumber,
      winner.card.cardNumber,
      winner.pattern.name,
      winner.round.drawCount,
      winner.verifiedAt.toISOString(),
    ]),
  ];
  return {
    filename: `${game.name.replace(/[^a-z0-9-_]+/gi, '-').replace(/^-|-$/g, '') || 'bingo'}-winners.csv`,
    content: `\uFEFF${rows.map((row) => row.map(escape).join(',')).join('\r\n')}`,
  };
}

export async function validateGamePattern(prisma, user, gameId, cells) {
  const game = await getAuthorizedGame(prisma, user, gameId);
  validatePatternGroups([cells], game.gridSize, game.freeCenter);
  return { valid: true, gridSize: game.gridSize, cells: [...new Set(cells)].sort((a, b) => a - b) };
}
