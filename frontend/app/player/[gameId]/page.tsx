import { PlayerClient } from '../../public-screens';

export default async function PlayerPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  return <PlayerClient gameId={gameId} />;
}
