# Help Desk

Sistema de chamados de suporte técnico desenvolvido para a atividade da FEMA. O projeto utiliza React com Vite no frontend e Node.js puro com SQLite no backend.

## Requisitos

- Node.js 20 ou superior
- npm

## Como executar

Abra dois terminais na pasta do projeto.

No primeiro, inicie a API:

```bash
cd backend
npm install
npm run dev
```

No segundo, inicie a interface:

```bash
cd frontend
npm install
npm run dev
```

Acesse `http://localhost:5173`. A API fica disponível em `http://localhost:3333`.

## Rotas da API

| Método | Rota | Função |
| --- | --- | --- |
| GET | `/chamados` | Lista os chamados |
| GET | `/chamados/:id` | Exibe um chamado |
| POST | `/chamados` | Abre um chamado |
| PUT | `/chamados/:id` | Edita um chamado |
| PATCH | `/chamados/:id/status` | Conclui ou reabre um chamado |

Os dados ficam persistidos em `backend/database.sqlite`. A tabela anterior de produtos não é removida pelo sistema.

## Build do frontend

```bash
cd frontend
npm run build
```
