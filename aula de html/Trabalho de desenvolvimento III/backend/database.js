import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { fileURLToPath } from 'url';

// Permite utilizar um banco temporário durante os testes.
const bancoPadrao = fileURLToPath(new URL('./database.sqlite', import.meta.url));
const arquivoDoBanco = process.env.DATABASE_FILE || bancoPadrao;

let db = null;

export async function abrirBanco() {
  if (db) return db;

  db = await open({
    filename: arquivoDoBanco,
    driver: sqlite3.Database
  });

  return db;
}

export async function inicializarBanco() {
  const conexao = await abrirBanco();

  await conexao.exec(`
    CREATE TABLE IF NOT EXISTS chamados (
      id TEXT PRIMARY KEY,
      titulo TEXT NOT NULL,
      descricao TEXT NOT NULL,
      solicitante TEXT NOT NULL,
      prioridade TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Aberto',
      criado_em TEXT NOT NULL
    );
  `);
}
