import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { ZodError, z } from 'zod';
import { HttpError } from '../lib/http.js';
import { isAllowedFrontendOrigin } from '../config/frontend-origins.js';
import {
  claimBingo,
  drawNumber,
  endRound,
  getPublicGameState,
  pauseRound,
  resumeRound,
  startRound,
} from '../services/game-service.js';

const gameCommandSchema = z.object({ roundId: z.string().min(1).max(30) }).strict();
const playerTokenHash = (token) => createHash('sha256').update(token).digest('hex');

function socketError(error) {
  if (error instanceof HttpError || error instanceof ZodError) {
    return { code: error.code ?? 'VALIDATION_ERROR', message: error.message };
  }
  return { code: 'INTERNAL_SERVER_ERROR', message: 'The game command could not be completed.' };
}

function acknowledge(callback, result) {
  if (typeof callback === 'function') callback(result);
}

export function createRealtimePublisher(io) {
  return {
    publish(gameId, event, payload) {
      io.to(`game:${gameId}`).emit(event, payload);
    },
    disconnectPlayer(_gameId, playerId) {
      io.in(`player:${playerId}`).disconnectSockets(true);
    },
  };
}

export function attachSocketHandlers(io, { prisma, config }) {
  const connectedPlayers = new Map();

  io.use(async (socket, next) => {
    try {
      const origin = socket.handshake.headers.origin;
      if (!isAllowedFrontendOrigin(origin, config)) throw new Error('Origin is not allowed.');

      const { gameId, role, accessToken, playerToken } = socket.handshake.auth ?? {};
      if (typeof gameId !== 'string' || !gameId) throw new Error('Game is required.');
      const game = await prisma.game.findFirst({
        where: { id: gameId, status: { not: 'DRAFT' } },
        select: { id: true, eventId: true, event: { select: { organizerId: true } } },
      });
      if (!game) throw new Error('Game not found.');

      if (role === 'display') {
        socket.data = { gameId, eventId: game.eventId, role };
        return next();
      }

      if (role === 'player') {
        if (typeof playerToken !== 'string' || playerToken.length < 32) throw new Error('Player authentication is required.');
        const player = await prisma.player.findFirst({
          where: { gameId, sessionTokenHash: playerTokenHash(playerToken), status: { not: 'REMOVED' } },
          select: { id: true, gameId: true },
        });
        if (!player) throw new Error('Player session is invalid.');
        socket.data = { gameId, eventId: game.eventId, role, playerId: player.id };
        return next();
      }

      if (role !== 'admin' || typeof accessToken !== 'string') {
        throw new Error('Socket authentication is required.');
      }
      const claims = jwt.verify(accessToken, config.JWT_ACCESS_SECRET);
      if (typeof claims !== 'object' || !claims.sub || !claims.sid) throw new Error('Access token is invalid.');
      const session = await prisma.session.findFirst({
        where: {
          id: claims.sid,
          userId: claims.sub,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        include: { user: true },
      });
      if (!session || session.user.status !== 'ACTIVE') throw new Error('Admin session is no longer active.');
      if (session.user.role !== 'SUPER_ADMIN' && game.event.organizerId !== session.user.id) {
        throw new Error('Admin does not have access to this game.');
      }
      socket.data = { gameId, eventId: game.eventId, role, user: session.user };
      return next();
    } catch {
      return next(new Error('Socket authentication failed.'));
    }
  });

  io.on('connection', async (socket) => {
    const { gameId, eventId, role, playerId } = socket.data;
    await socket.join([`game:${gameId}`, `event:${eventId}`]);
    if (playerId) {
      await socket.join(`player:${playerId}`);
      connectedPlayers.set(playerId, (connectedPlayers.get(playerId) ?? 0) + 1);
      await prisma.player.update({ where: { id: playerId }, data: { status: 'ACTIVE', lastSeenAt: new Date() } });
    }
    try {
      socket.emit('game:state', await getPublicGameState(prisma, gameId));
      socket.emit('game:reconnected', { gameId });
    } catch {
      socket.disconnect(true);
      return;
    }

    socket.on('game:join', (payload, callback) => {
      if (payload?.gameId && payload.gameId !== gameId) {
        return acknowledge(callback, { ok: false, error: { code: 'FORBIDDEN', message: 'This socket is scoped to another game.' } });
      }
      if (payload?.roundId) {
        prisma.gameRound.findFirst({ where: { id: payload.roundId, gameId } })
          .then((round) => {
            if (!round) return acknowledge(callback, { ok: false, error: { code: 'NOT_FOUND', message: 'Round not found.' } });
            return socket.join(`round:${round.id}`).then(() => acknowledge(callback, { ok: true, data: { gameId, roundId: round.id } }));
          })
          .catch(() => acknowledge(callback, { ok: false, error: { code: 'INTERNAL_SERVER_ERROR', message: 'Could not join this round.' } }));
        return;
      }
      return acknowledge(callback, { ok: true, data: { gameId } });
    });

    socket.on('game:leave', async (_payload, callback) => {
      await socket.leave(`game:${gameId}`);
      await socket.leave(`event:${eventId}`);
      acknowledge(callback, { ok: true });
    });

    socket.on('game:claim-bingo', async (payload, callback) => {
      if (role !== 'player') {
        return acknowledge(callback, { ok: false, error: { code: 'FORBIDDEN', message: 'Player access is required.' } });
      }
      try {
        const { roundId } = gameCommandSchema.parse(payload);
        const winner = await claimBingo(prisma, playerId, roundId, createRealtimePublisher(io));
        acknowledge(callback, { ok: true, data: winner });
      } catch (error) {
        acknowledge(callback, { ok: false, error: socketError(error) });
      }
    });

    const adminCommands = {
      'admin:start-game': startRound,
      'admin:pause-game': pauseRound,
      'admin:resume-game': resumeRound,
      'admin:draw-number': drawNumber,
      'admin:end-round': endRound,
    };
    for (const [event, command] of Object.entries(adminCommands)) {
      socket.on(event, async (payload, callback) => {
        if (role !== 'admin') {
          return acknowledge(callback, { ok: false, error: { code: 'FORBIDDEN', message: 'Admin access is required.' } });
        }
        try {
          const { roundId } = gameCommandSchema.parse(payload);
          const round = await prisma.gameRound.findFirst({ where: { id: roundId, gameId } });
          if (!round) throw new HttpError(404, 'Round not found.', 'NOT_FOUND');
          const result = await command(prisma, socket.data.user, roundId, createRealtimePublisher(io));
          acknowledge(callback, { ok: true, data: result });
        } catch (error) {
          acknowledge(callback, { ok: false, error: socketError(error) });
        }
      });
    }

    socket.on('disconnect', async () => {
      if (!playerId) return;
      const connections = (connectedPlayers.get(playerId) ?? 1) - 1;
      if (connections > 0) {
        connectedPlayers.set(playerId, connections);
        return;
      }
      connectedPlayers.delete(playerId);
      await prisma.player.updateMany({
        where: { id: playerId, status: 'ACTIVE' },
        data: { status: 'DISCONNECTED' },
      }).catch((error) => {
        console.error(JSON.stringify({ level: 'error', message: 'Failed to update disconnected player.', playerId, error: error.message }));
      });
    });
  });
}
