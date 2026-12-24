import { PlayerClient } from '../../../public-screens';

export default async function PlayerCardPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  return <PlayerClient gameId={gameId} showCard />;
}
