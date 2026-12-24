import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { asyncHandler, HttpError } from '../lib/http.js';
import { authenticate, requireRoles } from '../middleware/authenticate.js';
import { requireFrontendOrigin } from '../middleware/origin.js';
import { validateBody } from '../middleware/validate.js';
import { getAuthorizedPlayer } from '../services/game-service.js';
import {
  claimBingo,
  closeRegistration,
  createCustomPattern,
  createRound,
  createGame,
  deleteCustomPattern,
  drawNumber,
  endRound,
  exportGameWinnersCsv,
  getAuthorizedGame,
  getDefaultGameSettings,
  getGameOverview,
  getGameWinners,
  getPlayerGameState,
  getPublicGameState,
  getPublicJoinInfo,
  joinGame,
  listGamePatterns,
  listGamePlayers,
  listGames,
  pauseRound,
  publishGame,
  regeneratePublicToken,
  removePlayer,
  resetRound,
  resumeRound,
  startRound,
  updateCustomPattern,
  updateGame,
  updateRoundPatterns,
  validateGamePattern,
} from '../services/game-service.js';

const adminGameSchema = z.object({
  name: z.string().trim().min(1).max(120),
  maxPlayers: z.number().int().min(1).max(500).optional(),
  totalRounds: z.number().int().min(1).max(10).optional(),
  gridSize: z.union([z.literal(3), z.literal(4), z.literal(5)]).optional(),
  numberMin: z.number().int().min(1).max(999).optional(),
  numberMax: z.number().int().min(2).max(1000).optional(),
  freeCenter: z.boolean().optional(),
  allowMultipleWinners: z.boolean().optional(),
  allowMultiplePatterns: z.boolean().optional(),
  cardMode: z.enum(['FIXED_PER_GAME', 'REGENERATE_EACH_ROUND']).optional(),
  drawingMode: z.enum(['MANUAL', 'AUTOMATIC']).optional(),
  drawIntervalSeconds: z.number().int().min(3).max(120).optional(),
  soundEnabled: z.boolean().optional(),
  animationMode: z.enum(['STANDARD', 'CINEMATIC', 'REDUCED']).optional(),
  theme: z.enum(['PURPLE_ROYAL', 'GOLD_CELEBRATION', 'WEDDING_LUXURY', 'NEON_PARTY', 'CORPORATE_PREMIUM']).optional(),
}).strict();

const updateGameSchema = adminGameSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field must be provided.',
);
const playerNameSchema = z.object({
  displayName: z.string().trim().min(1).max(120),
}).strict();
const patternSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).nullable().optional(),
  cells: z.array(z.number().int().min(0).max(24)).min(1).max(25)
    .refine((cells) => new Set(cells).size === cells.length, 'Cells cannot repeat.'),
}).strict();
const patternUpdateSchema = patternSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field must be provided.',
);
const roundPatternsSchema = z.object({
  patternIds: z.array(z.string().min(1).max(30)).min(1).max(11)
    .refine((ids) => new Set(ids).size === ids.length, 'Patterns cannot repeat.'),
}).strict();
const resetSchema = z.object({ confirm: z.literal(true) }).strict();
const claimSchema = z.object({ roundId: z.string().min(1).max(30) }).strict();
const searchSchema = z.object({ search: z.string().trim().max(120).default('') }).strict();
const organizerSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email().trim().toLowerCase().max(254),
  password: z.string().min(12).max(128),
}).strict();
const organizerStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'DISABLED']),
}).strict();

function bearerToken(req) {
  const authorization = req.get('authorization');
  return authorization?.startsWith('Bearer ') ? authorization.slice(7) : null;
}

function playerAuthentication(prisma) {
  return asyncHandler(async (req, res, next) => {
    req.player = await getAuthorizedPlayer(prisma, bearerToken(req));
    next();
  });
}

export function createGamesRouter({ prisma, config, realtime = null }) {
  const router = Router();
  const adminAuth = [authenticate(prisma, config), requireRoles('SUPER_ADMIN', 'ORGANIZER')];
  const playerAuth = playerAuthentication(prisma);

  router.get('/admin/overview', ...adminAuth, asyncHandler(async (req, res) => {
    return res.json({ data: await getGameOverview(prisma, req.auth.user) });
  }));

  router.get('/events/:eventId/games', ...adminAuth, asyncHandler(async (req, res) => {
    return res.json({ data: await listGames(prisma, req.auth.user, req.params.eventId) });
  }));

  router.post('/events/:eventId/games', ...adminAuth, validateBody(adminGameSchema), asyncHandler(async (req, res) => {
    return res.status(201).json({
      data: await createGame(prisma, req.auth.user, req.params.eventId, req.validatedBody),
    });
  }));

  router.get('/games/:gameId', ...adminAuth, asyncHandler(async (req, res) => {
    return res.json({ data: await getAuthorizedGame(prisma, req.auth.user, req.params.gameId) });
  }));

  router.put('/games/:gameId', ...adminAuth, validateBody(updateGameSchema), asyncHandler(async (req, res) => {
    return res.json({
      data: await updateGame(prisma, req.auth.user, req.params.gameId, req.validatedBody),
    });
  }));

  router.post('/games/:gameId/publish', ...adminAuth, asyncHandler(async (req, res) => {
    return res.json({ data: await publishGame(prisma, req.auth.user, req.params.gameId, realtime) });
  }));

  router.post('/games/:gameId/close-registration', ...adminAuth, asyncHandler(async (req, res) => {
    return res.json({ data: await closeRegistration(prisma, req.auth.user, req.params.gameId, realtime) });
  }));

  router.post('/games/:gameId/regenerate-token', ...adminAuth, asyncHandler(async (req, res) => {
    const game = await regeneratePublicToken(prisma, req.auth.user, req.params.gameId);
    return res.json({ data: { publicToken: game.publicToken } });
  }));

  router.get('/games/:gameId/rounds', ...adminAuth, asyncHandler(async (req, res) => {
    const game = await getAuthorizedGame(prisma, req.auth.user, req.params.gameId);
    return res.json({ data: game.rounds });
  }));

  router.post('/games/:gameId/rounds', ...adminAuth, asyncHandler(async (req, res) => {
    return res.status(201).json({
      data: await createRound(prisma, req.auth.user, req.params.gameId),
    });
  }));

  router.put('/rounds/:roundId/patterns', ...adminAuth, validateBody(roundPatternsSchema), asyncHandler(async (req, res) => {
    return res.json({
      data: await updateRoundPatterns(prisma, req.auth.user, req.params.roundId, req.validatedBody.patternIds),
    });
  }));

  router.post('/rounds/:roundId/start', ...adminAuth, asyncHandler(async (req, res) => {
    return res.json({ data: await startRound(prisma, req.auth.user, req.params.roundId, realtime) });
  }));

  router.post('/rounds/:roundId/pause', ...adminAuth, asyncHandler(async (req, res) => {
    return res.json({ data: await pauseRound(prisma, req.auth.user, req.params.roundId, realtime) });
  }));

  router.post('/rounds/:roundId/resume', ...adminAuth, asyncHandler(async (req, res) => {
    return res.json({ data: await resumeRound(prisma, req.auth.user, req.params.roundId, realtime) });
  }));

  router.post('/rounds/:roundId/draw', ...adminAuth, asyncHandler(async (req, res) => {
    return res.json({ data: await drawNumber(prisma, req.auth.user, req.params.roundId, realtime) });
  }));

  router.post('/rounds/:roundId/end', ...adminAuth, asyncHandler(async (req, res) => {
    return res.json({ data: await endRound(prisma, req.auth.user, req.params.roundId, realtime) });
  }));

  router.post('/rounds/:roundId/reset', ...adminAuth, validateBody(resetSchema), asyncHandler(async (req, res) => {
    return res.json({
      data: await resetRound(prisma, req.auth.user, req.params.roundId, req.validatedBody.confirm, realtime),
    });
  }));

  router.get('/games/:gameId/patterns', ...adminAuth, asyncHandler(async (req, res) => {
    return res.json({ data: await listGamePatterns(prisma, req.auth.user, req.params.gameId) });
  }));

  router.post('/games/:gameId/patterns', ...adminAuth, validateBody(patternSchema), asyncHandler(async (req, res) => {
    return res.status(201).json({
      data: await createCustomPattern(prisma, req.auth.user, req.params.gameId, req.validatedBody),
    });
  }));

  router.post('/games/:gameId/patterns/validate', ...adminAuth, validateBody(z.object({
    cells: patternSchema.shape.cells,
  }).strict()), asyncHandler(async (req, res) => {
    return res.json({
      data: await validateGamePattern(prisma, req.auth.user, req.params.gameId, req.validatedBody.cells),
    });
  }));

  router.put('/patterns/:patternId', ...adminAuth, validateBody(patternUpdateSchema), asyncHandler(async (req, res) => {
    return res.json({
      data: await updateCustomPattern(prisma, req.auth.user, req.params.patternId, req.validatedBody),
    });
  }));

  router.delete('/patterns/:patternId', ...adminAuth, asyncHandler(async (req, res) => {
    await deleteCustomPattern(prisma, req.auth.user, req.params.patternId);
    return res.status(204).end();
  }));

  router.get('/games/:gameId/players', ...adminAuth, asyncHandler(async (req, res) => {
    const parsed = searchSchema.safeParse(req.query);
    if (!parsed.success) throw new HttpError(400, 'Search parameters are invalid.', 'VALIDATION_ERROR');
    return res.json({ data: await listGamePlayers(prisma, req.auth.user, req.params.gameId, parsed.data.search) });
  }));

  router.delete('/players/:playerId', ...adminAuth, asyncHandler(async (req, res) => {
    return res.json({ data: await removePlayer(prisma, req.auth.user, req.params.playerId, realtime) });
  }));

  router.get('/games/:gameId/winners', ...adminAuth, asyncHandler(async (req, res) => {
    return res.json({ data: await getGameWinners(prisma, req.auth.user, req.params.gameId) });
  }));

  router.get('/games/:gameId/export', ...adminAuth, asyncHandler(async (req, res) => {
    const file = await exportGameWinnersCsv(prisma, req.auth.user, req.params.gameId);
    res.set('Content-Type', 'text/csv; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="${file.filename}"`);
    return res.send(file.content);
  }));

  router.get('/join/:token', asyncHandler(async (req, res) => {
    return res.json({ data: await getPublicJoinInfo(prisma, req.params.token) });
  }));

  router.get('/join/:token/status', asyncHandler(async (req, res) => {
    const game = await getPublicJoinInfo(prisma, req.params.token);
    return res.json({
      data: {
        status: game.status,
        playerCount: game.playerCount,
        maxPlayers: game.maxPlayers,
        remainingSeats: game.remainingSeats,
      },
    });
  }));

  router.post('/join/:token', requireFrontendOrigin(config), validateBody(playerNameSchema), asyncHandler(async (req, res) => {
    return res.status(201).json({
      data: await joinGame(prisma, req.params.token, req.validatedBody.displayName, realtime),
    });
  }));

  router.get('/games/:gameId/state', asyncHandler(async (req, res) => {
    return res.json({ data: await getPublicGameState(prisma, req.params.gameId) });
  }));

  router.get('/games/:gameId/results', asyncHandler(async (req, res) => {
    const state = await getPublicGameState(prisma, req.params.gameId);
    return res.json({
      data: {
        event: state.event,
        game: { id: state.id, name: state.name, status: state.status, playerCount: state.playerCount },
        rounds: state.rounds.map((round) => ({
          roundNumber: round.roundNumber,
          drawCount: round.drawCount,
          status: round.status,
          winners: round.winners,
        })),
      },
    });
  }));

  router.get('/player/session', playerAuth, asyncHandler(async (req, res) => {
    const state = await getPlayerGameState(prisma, req.player.id, req.player.gameId);
    return res.json({ data: state });
  }));

  router.get('/players/:playerId/card', playerAuth, asyncHandler(async (req, res) => {
    if (req.player.id !== req.params.playerId) {
      throw new HttpError(403, 'Players can only access their own card.', 'FORBIDDEN');
    }
    const state = await getPlayerGameState(prisma, req.player.id, req.player.gameId);
    return res.json({ data: state.card });
  }));

  router.post('/players/:playerId/claim-bingo', playerAuth, validateBody(claimSchema), asyncHandler(async (req, res) => {
    if (req.player.id !== req.params.playerId) {
      throw new HttpError(403, 'Players can only claim Bingo for their own card.', 'FORBIDDEN');
    }
    return res.json({
      data: await claimBingo(prisma, req.player.id, req.validatedBody.roundId, realtime),
    });
  }));

  router.get('/admin/settings', ...adminAuth, asyncHandler(async (req, res) => {
    if (req.auth.user.role !== 'SUPER_ADMIN') throw new HttpError(403, 'Super admin access is required.', 'FORBIDDEN');
    const settings = await getDefaultGameSettings(prisma);
    return res.json({
      data: {
        defaultMaxPlayers: settings.maxPlayers,
        defaultRounds: settings.totalRounds,
        defaultGridSize: settings.gridSize,
        defaultNumberMin: settings.numberMin,
        defaultNumberMax: settings.numberMax,
      },
    });
  }));

  router.put('/admin/settings', ...adminAuth, validateBody(z.object({
    defaultMaxPlayers: z.number().int().min(1).max(500),
    defaultRounds: z.number().int().min(1).max(10),
    defaultGridSize: z.union([z.literal(3), z.literal(4), z.literal(5)]),
    defaultNumberMin: z.number().int().min(1).max(999),
    defaultNumberMax: z.number().int().min(2).max(1000),
  }).strict()), asyncHandler(async (req, res) => {
    if (req.auth.user.role !== 'SUPER_ADMIN') throw new HttpError(403, 'Super admin access is required.', 'FORBIDDEN');
    if (req.validatedBody.defaultNumberMax - req.validatedBody.defaultNumberMin + 1 < req.validatedBody.defaultGridSize ** 2) {
      throw new HttpError(400, 'The default number range is too small for the selected grid.', 'VALIDATION_ERROR');
    }
    const settings = Object.entries(req.validatedBody);
    await prisma.$transaction(settings.map(([key, value]) => prisma.systemSetting.upsert({
      where: { key },
      create: { key, value: String(value) },
      update: { value: String(value) },
    })));
    return res.json({ data: req.validatedBody });
  }));

  router.get('/admin/organizers', ...adminAuth, asyncHandler(async (req, res) => {
    if (req.auth.user.role !== 'SUPER_ADMIN') throw new HttpError(403, 'Super admin access is required.', 'FORBIDDEN');
    const users = await prisma.user.findMany({
      where: { role: 'ORGANIZER' },
      select: { id: true, name: true, email: true, status: true, createdAt: true, _count: { select: { events: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ data: users });
  }));

  router.post('/admin/organizers', ...adminAuth, validateBody(organizerSchema), asyncHandler(async (req, res) => {
    if (req.auth.user.role !== 'SUPER_ADMIN') throw new HttpError(403, 'Super admin access is required.', 'FORBIDDEN');
    const passwordHash = await bcrypt.hash(req.validatedBody.password, 12);
    const user = await prisma.user.create({
      data: {
        name: req.validatedBody.name,
        email: req.validatedBody.email,
        passwordHash,
        role: 'ORGANIZER',
      },
      select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
    });
    return res.status(201).json({ data: user });
  }));

  router.put('/admin/organizers/:userId/status', ...adminAuth, validateBody(organizerStatusSchema), asyncHandler(async (req, res) => {
    if (req.auth.user.role !== 'SUPER_ADMIN') throw new HttpError(403, 'Super admin access is required.', 'FORBIDDEN');
    const target = await prisma.user.findFirst({
      where: { id: req.params.userId, role: 'ORGANIZER' },
      select: { id: true },
    });
    if (!target) throw new HttpError(404, 'Organizer not found.', 'NOT_FOUND');
    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: target.id },
        data: { status: req.validatedBody.status },
        select: { id: true, name: true, email: true, role: true, status: true },
      });
      if (req.validatedBody.status === 'DISABLED') {
        await tx.session.updateMany({
          where: { userId: target.id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      return updated;
    });
    return res.json({ data: user });
  }));

  return router;
}
