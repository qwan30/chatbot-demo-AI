import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.DATABASE_URL) {
  console.warn("⚠ WARNING: DATABASE_URL environment variable is not defined!");
}

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes("supabase") || process.env.NODE_ENV === "production" 
    ? { rejectUnauthorized: false } 
    : undefined
});

export const db = {
  query: (text: string, params?: any[]) => pool.query(text, params)
};
