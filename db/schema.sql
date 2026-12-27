-- Esquema de gastos-app
-- Decisiones clave:
--  - Una "economia" es un espacio compartido (tipo grupo de Tricount); varios usuarios
--    pueden pertenecer a la misma economia. El gasto no lleva autor obligatorio,
--    pero el ingreso si (created_by_user_id).
--  - Solo existen dos cuentas reales por economia: Banco y Efectivo. Sacar dinero de
--    cajero es una transferencia entre ambas, no un gasto.
--  - Ningun balance mensual se guarda: siempre se calcula a partir de los movimientos
--    (ver db/queries.sql) a partir de accounts.initial_balance.

CREATE DATABASE IF NOT EXISTS gastos_app
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE gastos_app;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE economies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  join_code VARCHAR(10) NOT NULL UNIQUE, -- codigo para que otra persona se una (tipo Tricount)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE economy_members (
  economy_id INT NOT NULL,
  user_id INT NOT NULL,
  role ENUM('owner', 'member') NOT NULL DEFAULT 'member',
  joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (economy_id, user_id),
  FOREIGN KEY (economy_id) REFERENCES economies(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Exactamente dos filas por economia: una 'bank' y otra 'cash'. Se crean
-- automaticamente al crear la economia (ver backend/src/controllers/economyController.js).
CREATE TABLE accounts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  economy_id INT NOT NULL,
  name VARCHAR(50) NOT NULL,
  type ENUM('bank', 'cash') NOT NULL,
  initial_balance DECIMAL(10, 2) NOT NULL DEFAULT 0,
  initial_balance_date DATE NOT NULL,
  FOREIGN KEY (economy_id) REFERENCES economies(id) ON DELETE CASCADE,
  UNIQUE KEY unique_economy_account_type (economy_id, type)
);

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  economy_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  type ENUM('expense', 'income') NOT NULL,
  color VARCHAR(7) NOT NULL DEFAULT '#888888',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (economy_id) REFERENCES economies(id) ON DELETE CASCADE
);

CREATE TABLE transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  economy_id INT NOT NULL,
  account_id INT NOT NULL,
  category_id INT NULL, -- obligatoria para expense/income; NULL para transfer
  created_by_user_id INT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  type ENUM('expense', 'income', 'transfer') NOT NULL,
  transfer_to_account_id INT NULL, -- obligatorio para transfer; NULL en los demas casos
  source VARCHAR(100) NULL,
  description VARCHAR(255) NULL,
  transaction_date DATE NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (economy_id) REFERENCES economies(id) ON DELETE CASCADE,
  FOREIGN KEY (account_id) REFERENCES accounts(id),
  FOREIGN KEY (category_id) REFERENCES categories(id),
  FOREIGN KEY (created_by_user_id) REFERENCES users(id),
  FOREIGN KEY (transfer_to_account_id) REFERENCES accounts(id),
  INDEX idx_economy_date (economy_id, transaction_date),
  INDEX idx_account_date (account_id, transaction_date),
  INDEX idx_category (category_id),
  CONSTRAINT chk_amount_positive CHECK (amount > 0),
  CONSTRAINT chk_category_or_transfer CHECK (
    (type IN ('expense', 'income') AND category_id IS NOT NULL AND transfer_to_account_id IS NULL)
    OR (type = 'transfer' AND category_id IS NULL AND transfer_to_account_id IS NOT NULL)
  )
);

-- Categorias por defecto sugeridas al crear una economia nueva.
-- (El backend las inserta con el economy_id real; esto es solo referencia.)
-- Gastos: Alimentacion, Gasolina, Vivienda, Ocio, Salud, Ropa, Facturas, Mascotas, Otros
-- Ingresos: Nomina, Trabajo extra, Wallapop, Regalos, Inversiones, Otros
