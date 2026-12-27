import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
  // El MySQL de Railway usa caching_sha2_password y mysql2 exige TLS (o este
  // flag) para recuperar la clave publica del servidor. El trafico va por la
  // red privada interna de Railway (DB_HOST=*.railway.internal), no por
  // internet, así que asumir ese riesgo aquí es razonable; en un MySQL
  // expuesto directamente a internet se usaría TLS en su lugar.
  enableKeepAlive: true,
  ...(process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL !== 'false'
    ? { allowPublicKeyRetrieval: true }
    : {}),
});
