// Aplica backend/db/schema.sql contra la base de datos configurada por las
// variables de entorno (DB_HOST, DB_USER, etc.). Pensado para ejecutarse como
// preDeployCommand en Railway, donde esas variables ya apuntan al servicio
// MySQL del proyecto sin que nadie tenga que copiar credenciales a mano.
// Es idempotente: todas las tablas usan CREATE TABLE IF NOT EXISTS.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from '../db/pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.join(__dirname, '..', '..', 'db', 'schema.sql');

async function migrate() {
  const sql = fs.readFileSync(schemaPath, 'utf8');

  // Split simple por ';' al final de sentencia. El esquema no usa ';' dentro
  // de cadenas ni delimitadores, así que esto es seguro para este fichero.
  const statements = sql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const conn = await pool.getConnection();
  try {
    for (const statement of statements) {
      await conn.query(statement);
    }
    console.log(`Migración aplicada: ${statements.length} sentencias ejecutadas.`);
  } finally {
    conn.release();
  }
  await pool.end();
}

migrate().catch((err) => {
  console.error('Error aplicando la migración:', err);
  process.exit(1);
});
