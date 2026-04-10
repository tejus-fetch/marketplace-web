import postgres from "postgres";

const globalForDb = globalThis as unknown as { sql: ReturnType<typeof postgres> | undefined };

export function getSql() {
  if (!globalForDb.sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    globalForDb.sql = postgres(url, {
      max: 10,
      idle_timeout: 20,
      connect_timeout: 10,
    });
  }
  return globalForDb.sql;
}
