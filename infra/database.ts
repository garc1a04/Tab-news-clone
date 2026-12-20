import { Pool, type QueryResult, type QueryResultRow } from "pg";

let pool: Pool | null = null;

function shouldUseSsl(connectionString: string): boolean {
  if (process.env.POSTGRES_SSL === "false") {
    return false;
  }
  if (process.env.POSTGRES_SSL === "true") {
    return true;
  }

  try {
    const { hostname, searchParams } = new URL(connectionString);
    const sslMode = searchParams.get("sslmode");

    if (sslMode === "disable") {
      return false;
    }
    if (sslMode && sslMode !== "disable") {
      return true;
    }

    return hostname !== "localhost" && hostname !== "127.0.0.1";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

function getPool(): Pool {
  if (pool) {
    return pool;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("A variável de ambiente DATABASE_URL não está definida.");
  }

  pool = new Pool({
    connectionString,
    ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: false } : false,
  });

  return pool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}
