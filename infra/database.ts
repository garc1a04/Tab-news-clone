import { Pool, type QueryResult, type QueryResultRow } from "pg";

let pool: Pool | null = null;

function shouldUseSsl(host?: string, connectionString?: string): boolean {
  if (process.env.POSTGRES_SSL === "false") {
    return false;
  }
  if (process.env.POSTGRES_SSL === "true") {
    return true;
  }

  if (host) {
    return host !== "localhost" && host !== "127.0.0.1";
  }

  if (connectionString) {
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

  return process.env.NODE_ENV === "production";
}

function getPool(): Pool {
  if (pool) {
    return pool;
  }

  const hasSeparateCredentials =
    Boolean(process.env.POSTGRES_HOST) &&
    Boolean(process.env.POSTGRES_USER) &&
    Boolean(process.env.POSTGRES_DB) &&
    Boolean(process.env.POSTGRES_PASSWORD);

  if (hasSeparateCredentials) {
    const host = process.env.POSTGRES_HOST!;
    pool = new Pool({
      host,
      port: Number.parseInt(process.env.POSTGRES_PORT ?? "5432", 10),
      user: process.env.POSTGRES_USER,
      database: process.env.POSTGRES_DB,
      password: process.env.POSTGRES_PASSWORD,
      ssl: shouldUseSsl(host) ? { rejectUnauthorized: false } : false,
    });

    return pool;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "Credenciais do banco de dados não configuradas (defina POSTGRES_HOST/POSTGRES_USER/POSTGRES_DB/POSTGRES_PASSWORD ou DATABASE_URL).",
    );
  }

  pool = new Pool({
    connectionString,
    ssl: shouldUseSsl(undefined, connectionString)
      ? { rejectUnauthorized: false }
      : false,
  });

  return pool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}
