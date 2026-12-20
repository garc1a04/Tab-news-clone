import { Pool, type QueryResult, type QueryResultRow } from "pg";

let pool: Pool | null = null;

function getPool(): Pool {
  if (pool) {
    return pool;
  }

  const connectionString = process.env.DATABASE_URL;

  pool = connectionString
    ? new Pool({ connectionString })
    : new Pool({
        host: process.env.POSTGRES_HOST ?? "localhost",
        port: Number.parseInt(process.env.POSTGRES_PORT ?? "5432", 10),
        user: process.env.POSTGRES_USER ?? "local_user",
        database: process.env.POSTGRES_DB ?? "local_db",
        password: process.env.POSTGRES_PASSWORD ?? "local_password",
      });

  return pool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}
