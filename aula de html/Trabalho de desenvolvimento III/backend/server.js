import http from 'http';
import { manipuladorDeRotas } from './routes.js';
import { json } from './middlewares/json.js';
import { inicializarBanco } from './database.js';

const PORTA = 3333;

const server = http.createServer(async (request, response) => {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  response.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    return response.end();
  }

  try {
    const corpoValido = await json(request, response);
    if (!corpoValido) return;

    await manipuladorDeRotas(request, response);
  } catch (erro) {
    console.error('Erro inesperado:', erro);

    if (!response.headersSent) {
      response.writeHead(500);
    }

    if (!response.writableEnded) {
      response.end(JSON.stringify({ erro: 'Ocorreu um erro interno no servidor.' }));
    }
  }
});

inicializarBanco()
  .then(() => {
    server.listen(PORTA, () => {
      console.log(`API rodando em http://localhost:${PORTA}`);
    });
  })
  .catch((erro) => {
    console.error('Não foi possível inicializar o banco de dados:', erro);
    process.exit(1);
  });
