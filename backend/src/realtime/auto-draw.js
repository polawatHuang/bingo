import { drawNumber } from '../services/game-service.js';

export function startAutoDrawScheduler({ prisma, realtime, intervalMs = 1000 }) {
  const inFlight = new Set();
  let stopped = false;

  async function runDueRounds() {
    if (stopped) return;
    const rounds = await prisma.gameRound.findMany({
      where: {
        status: 'ACTIVE',
        game: { status: 'IN_PROGRESS', drawingMode: 'AUTOMATIC' },
      },
      include: { game: { select: { drawIntervalSeconds: true } } },
    });

    await Promise.all(rounds.map(async (round) => {
      if (inFlight.has(round.id)) return;
      const latestDraw = await prisma.drawnNumber.findFirst({
        where: { roundId: round.id },
        orderBy: { sequence: 'desc' },
        select: { drawnAt: true },
      });
      const dueAt = latestDraw?.drawnAt ?? round.startedAt;
      if (!dueAt || Date.now() - dueAt.getTime() < round.game.drawIntervalSeconds * 1000) return;
      if (inFlight.has(round.id)) return;

      inFlight.add(round.id);
      try {
        await drawNumber(prisma, { id: null, role: 'SUPER_ADMIN' }, round.id, realtime);
      } catch (error) {
        if (error.status !== 409) {
          console.error(JSON.stringify({
            level: 'error',
            message: 'Automatic number drawing failed.',
            roundId: round.id,
            code: error.code ?? 'INTERNAL_SERVER_ERROR',
          }));
        }
      } finally {
        inFlight.delete(round.id);
      }
    }));
  }

  const timer = setInterval(() => {
    runDueRounds().catch((error) => {
      console.error(JSON.stringify({
        level: 'error',
        message: 'Automatic draw scheduler failed.',
        error: error instanceof Error ? error.message : 'Unknown scheduler error.',
      }));
    });
  }, intervalMs);
  timer.unref();
  runDueRounds().catch((error) => {
    console.error(JSON.stringify({
      level: 'error',
      message: 'Automatic draw scheduler failed during recovery.',
      error: error instanceof Error ? error.message : 'Unknown scheduler error.',
    }));
  });

  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
