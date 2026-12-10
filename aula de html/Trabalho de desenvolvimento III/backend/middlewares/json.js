export async function json(request, response) {
  let body = '';

  try {
    for await (const chunk of request) {
      body += chunk;
    }

    request.body = body ? JSON.parse(body) : {};
    return true;
  } catch {
    response.writeHead(400);
    response.end(JSON.stringify({ erro: 'O corpo da requisição contém um JSON inválido.' }));
    return false;
  }
}
