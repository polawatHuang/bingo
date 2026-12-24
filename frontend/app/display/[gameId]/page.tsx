import { ProjectorClient } from '../../public-screens';

export default async function DisplayPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  return <ProjectorClient gameId={gameId} />;
}
