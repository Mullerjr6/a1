import { randomUUID } from 'crypto';
import { abrirBanco } from './database.js';

const PRIORIDADES_VALIDAS = ['Baixa', 'Media', 'Alta'];

function enviarJson(response, status, dados) {
  response.writeHead(status);
  return response.end(JSON.stringify(dados));
}

function textoInvalido(valor) {
  return typeof valor !== 'string' || valor.trim() === '';
}

function validarCampos(dados, camposObrigatorios = []) {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    return 'Envie os dados do chamado em um objeto JSON válido.';
  }

  for (const campo of camposObrigatorios) {
    if (textoInvalido(dados[campo])) {
      return `O campo ${campo} é obrigatório.`;
    }
  }

  const camposDeTexto = ['titulo', 'descricao', 'solicitante'];

  for (const campo of camposDeTexto) {
    if (campo in dados && dados[campo] !== null && textoInvalido(dados[campo])) {
      return `O campo ${campo} não pode ficar vazio.`;
    }
  }

  if (
    'prioridade' in dados &&
    dados.prioridade !== null &&
    !PRIORIDADES_VALIDAS.includes(dados.prioridade)
  ) {
    return 'Prioridade inválida. Use Baixa, Media ou Alta.';
  }

  return null;
}

async function buscarChamadoPorId(db, id) {
  return db.get('SELECT * FROM chamados WHERE id = ?', [id]);
}

export async function manipuladorDeRotas(request, response) {
  const { method, body } = request;
  const { pathname } = new URL(request.url, 'http://localhost');
  const db = await abrirBanco();
  const rotaComId = pathname.match(/^\/chamados\/([^/]+)$/);
  const rotaStatus = pathname.match(/^\/chamados\/([^/]+)\/status$/);

  // GET - Listar chamados
  if (pathname === '/chamados' && method === 'GET') {
    const chamados = await db.all(
      'SELECT * FROM chamados ORDER BY criado_em DESC'
    );

    return enviarJson(response, 200, chamados);
  }

  // GET - Consultar chamado por ID
  if (rotaComId && method === 'GET') {
    const id = decodeURIComponent(rotaComId[1]);
    const chamado = await buscarChamadoPorId(db, id);

    if (!chamado) {
      return enviarJson(response, 404, { erro: 'Chamado não encontrado.' });
    }

    return enviarJson(response, 200, chamado);
  }

  // POST - Cadastrar chamado
  if (pathname === '/chamados' && method === 'POST') {
    const dados = body || {};
    const camposObrigatorios = [
      'titulo',
      'descricao',
      'solicitante',
      'prioridade'
    ];
    const erro = validarCampos(dados, camposObrigatorios);

    if (erro) {
      return enviarJson(response, 400, { erro });
    }

    const chamado = {
      id: randomUUID(),
      titulo: dados.titulo.trim(),
      descricao: dados.descricao.trim(),
      solicitante: dados.solicitante.trim(),
      prioridade: dados.prioridade,
      status: 'Aberto',
      criado_em: new Date().toISOString()
    };

    await db.run(
      `INSERT INTO chamados
        (id, titulo, descricao, solicitante, prioridade, status, criado_em)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        chamado.id,
        chamado.titulo,
        chamado.descricao,
        chamado.solicitante,
        chamado.prioridade,
        chamado.status,
        chamado.criado_em
      ]
    );

    return enviarJson(response, 201, {
      mensagem: 'Chamado aberto com sucesso!',
      chamado
    });
  }

  // PUT - Editar chamado
  if (rotaComId && method === 'PUT') {
    const id = decodeURIComponent(rotaComId[1]);
    const chamado = await buscarChamadoPorId(db, id);

    if (!chamado) {
      return enviarJson(response, 404, { erro: 'Chamado não encontrado.' });
    }

    const dados = body || {};
    const erro = validarCampos(dados);

    if (erro) {
      return enviarJson(response, 400, { erro });
    }

    const chamadoAtualizado = {
      ...chamado,
      titulo: (dados.titulo ?? chamado.titulo).trim(),
      descricao: (dados.descricao ?? chamado.descricao).trim(),
      solicitante: (dados.solicitante ?? chamado.solicitante).trim(),
      prioridade: dados.prioridade ?? chamado.prioridade
    };

    await db.run(
      `UPDATE chamados
       SET titulo = ?, descricao = ?, solicitante = ?, prioridade = ?
       WHERE id = ?`,
      [
        chamadoAtualizado.titulo,
        chamadoAtualizado.descricao,
        chamadoAtualizado.solicitante,
        chamadoAtualizado.prioridade,
        id
      ]
    );

    return enviarJson(response, 200, {
      mensagem: 'Chamado atualizado com sucesso!',
      chamado: chamadoAtualizado
    });
  }

  // PATCH - Alterar status do chamado
  if (rotaStatus && method === 'PATCH') {
    const id = decodeURIComponent(rotaStatus[1]);
    const chamado = await buscarChamadoPorId(db, id);

    if (!chamado) {
      return enviarJson(response, 404, { erro: 'Chamado não encontrado.' });
    }

    const novoStatus = chamado.status === 'Aberto' ? 'Resolvido' : 'Aberto';

    await db.run(
      'UPDATE chamados SET status = ? WHERE id = ?',
      [novoStatus, id]
    );

    return enviarJson(response, 200, {
      mensagem: novoStatus === 'Resolvido'
        ? 'Chamado concluído com sucesso!'
        : 'Chamado reaberto com sucesso!',
      chamado: { ...chamado, status: novoStatus }
    });
  }

  return enviarJson(response, 404, { erro: 'Rota não encontrada.' });
}
