import mysql from "mysql2/promise";

export const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "zhihuixiaoben",
  charset: "utf8mb4",
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: true
});

export async function queryOne<T>(sql: string, params: Record<string, unknown> = {}): Promise<T | null> {
  const [rows] = await pool.execute(sql, dbParams(params));
  const items = rows as T[];
  return items[0] || null;
}

export async function queryMany<T>(sql: string, params: Record<string, unknown> = {}): Promise<T[]> {
  const [rows] = await pool.execute(sql, dbParams(params));
  return rows as T[];
}

export function dbParams(params: Record<string, unknown>): any {
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, value === undefined ? null : value])
  );
}
