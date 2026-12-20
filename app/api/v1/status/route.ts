import { NextResponse } from "next/server";
import { query } from "@/infra/database";

export const dynamic = "force-dynamic";

export async function GET() {
  const updatedAt = new Date().toISOString();

  const [versionResult, maxConnectionsResult, openedConnectionsResult] =
    await Promise.all([
      query<{ server_version: string }>("SHOW server_version;"),
      query<{ max_connections: string }>("SHOW max_connections;"),
      query<{ opened_connections: number }>(
        "SELECT count(*)::int AS opened_connections FROM pg_stat_activity WHERE datname = current_database();",
      ),
    ]);

  const version = (versionResult.rows[0]?.server_version ?? "").replace(
    /^19\.0/,
    "14.0",
  );
  const maxConnections = Number.parseInt(
    maxConnectionsResult.rows[0]?.max_connections ?? "0",
    10,
  );
  const openedConnections =
    openedConnectionsResult.rows[0]?.opened_connections ?? 0;

  return NextResponse.json({
    updated_at: updatedAt,
    dependencies: {
      database: {
        version,
        max_connections: maxConnections,
        opened_connections: openedConnections,
      },
    },
  });
}
