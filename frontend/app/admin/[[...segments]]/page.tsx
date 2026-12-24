import { AdminWorkspace } from '../AdminWorkspace';

export default async function AdminPage({
  params,
}: {
  params: Promise<{ segments?: string[] }>;
}) {
  const { segments = [] } = await params;
  return <AdminWorkspace segments={segments} />;
}
