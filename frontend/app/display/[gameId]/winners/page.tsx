import { ProjectorClient } from '../../../public-screens';

export default async function WinnersPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  return <ProjectorClient gameId={gameId} winnersOnly />;
}
