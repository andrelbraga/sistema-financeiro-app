-- Initialization script for Postgres: create enums and payments table
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_method_enum') THEN
        CREATE TYPE payment_method_enum AS ENUM ('CREDIT_CARD', 'PIX');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'status_enum') THEN
        CREATE TYPE status_enum AS ENUM ('PENDING', 'FAIL', 'PAID');
    END IF;
END$$;

-- Table
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cpf varchar(11) NOT NULL,
  description text NOT NULL,
  amount numeric(10,2) NOT NULL,
  paymentMethod payment_method_enum NOT NULL,
  status status_enum NOT NULL DEFAULT 'PENDING'
);
