import { db } from "./postgres.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

export async function runMigrations() {
  try {
    if (!process.env.DATABASE_URL) {
      console.warn("⚠ DATABASE_URL not set. Skipping database migrations.");
      return;
    }

    // 1. Idempotency Check: Skip migration if database is already initialized
    const checkRes = await db.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'Users'
      );
    `);
    
    const tableExists = checkRes.rows[0]?.exists;
    if (tableExists) {
      console.log("✓ Database tables already exist. Skipping migrations.");
      
      // Dynamic column checks for ExpertProfiles packages/faqs
      try {
        await db.query(`ALTER TABLE "ExpertProfiles" ADD COLUMN IF NOT EXISTS "ServicePackagesJson" TEXT`);
        console.log("✓ Checked/Added ServicePackagesJson column to ExpertProfiles");
      } catch (e: any) {
        console.error("Compatibility update failed for ServicePackagesJson:", e.message);
      }
      try {
        await db.query(`ALTER TABLE "ExpertProfiles" ADD COLUMN IF NOT EXISTS "ServiceFaqsJson" TEXT`);
        console.log("✓ Checked/Added ServiceFaqsJson column to ExpertProfiles");
      } catch (e: any) {
        console.error("Compatibility update failed for ServiceFaqsJson:", e.message);
      }
      return;
    }

    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    
    let sqlPath = path.resolve(__dirname, "../../../scripts/schema/002-app-tables.sql");
    if (!fs.existsSync(sqlPath)) {
      sqlPath = path.resolve(process.cwd(), "scripts/schema/002-app-tables.sql");
      if (!fs.existsSync(sqlPath)) {
        sqlPath = path.resolve(process.cwd(), "../scripts/schema/002-app-tables.sql");
      }
    }
    
    console.log(`Reading SQL migration from: ${sqlPath}`);
    const sql = fs.readFileSync(sqlPath, "utf8");
    
    console.log("Applying PostgreSQL schema migrations to Supabase...");
    await db.query(sql);
    console.log("✓ Database migrations applied successfully!");
  } catch (error: any) {
    console.error("Migration failed:", error.message || error);
    process.exit(1);
  }
}

// Self-execute if run directly
const isMain = process.argv[1] && (
  process.argv[1].endsWith("migrate.ts") || 
  process.argv[1].endsWith("migrate.js")
);
if (isMain) {
  runMigrations();
}
