import WorkoutPlayer from "@/components/workout-player";
import { getAdminSession } from "@/app/admin-auth";

export const dynamic = "force-dynamic";

export default async function FullMixesPage({ searchParams }: {
  searchParams: Promise<{ collection?: string | string[] }>;
}) {
  const [admin, params] = await Promise.all([getAdminSession(), searchParams]);
  return <WorkoutPlayer initialCollection={params.collection === "strength" ? "strength" : "run"} isAdmin={Boolean(admin)} />;
}
