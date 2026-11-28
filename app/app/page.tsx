import SessionApp from "@/components/session-app";
import { getAdminSession } from "@/app/admin-auth";

export const dynamic = "force-dynamic";

export default async function ApplicationPage({ searchParams }: {
  searchParams: Promise<{ collection?: string | string[] }>;
}) {
  const [admin, params] = await Promise.all([getAdminSession(), searchParams]);
  const initialScene = params.collection === "run" || params.collection === "strength" ? params.collection : undefined;
  return <SessionApp role={admin ? "admin" : "guest"} displayName={admin ? "Zimo" : "Guest"} initialScene={initialScene} />;
}
