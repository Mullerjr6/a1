import { useEffect, useMemo, useState } from 'react';
import './App.css';

const API_URL = 'http://localhost:3333/chamados';
const FORMULARIO_INICIAL = {
  titulo: '',
  solicitante: '',
  descricao: '',
  prioridade: 'Baixa'
};

function formatarData(data) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short'
  }).format(new Date(data));
}

async function requisicaoApi(url = '', opcoes = {}) {
  const resposta = await fetch(`${API_URL}${url}`, opcoes);
  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    throw new Error(dados.erro || 'Não foi possível concluir a solicitação.');
  }

  return dados;
}

export default function App() {
  const [dataAtual] = useState(() => new Date().toLocaleDateString('pt-BR'));
  const [chamados, setChamados] = useState([]);
  const [formulario, setFormulario] = useState(FORMULARIO_INICIAL);
  const [idEmEdicao, setIdEmEdicao] = useState(null);
  const [detalhes, setDetalhes] = useState(null);
  const [pesquisa, setPesquisa] = useState('');
  const [filtroPrioridade, setFiltroPrioridade] = useState('Todas');
  const [filtroStatus, setFiltroStatus] = useState('Todos');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [acaoEmAndamento, setAcaoEmAndamento] = useState(null);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  async function carregarChamados() {
    setCarregando(true);
    setErro('');

    try {
      const dados = await requisicaoApi();
      setChamados(dados);
    } catch {
      setErro('Não foi possível conectar ao backend. Verifique se a API está rodando na porta 3333.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- busca inicial da API
    carregarChamados();
  }, []);

  useEffect(() => {
    if (!sucesso) return undefined;
    const temporizador = setTimeout(() => setSucesso(''), 4000);
    return () => clearTimeout(temporizador);
  }, [sucesso]);

  useEffect(() => {
    function fecharComEscape(event) {
      if (event.key === 'Escape') setDetalhes(null);
    }

    window.addEventListener('keydown', fecharComEscape);
    return () => window.removeEventListener('keydown', fecharComEscape);
  }, []);

  const indicadores = useMemo(() => ({
    total: chamados.length,
    abertos: chamados.filter((chamado) => chamado.status === 'Aberto').length,
    resolvidos: chamados.filter((chamado) => chamado.status === 'Resolvido').length
  }), [chamados]);

  const chamadosFiltrados = useMemo(() => {
    const termo = pesquisa.trim().toLocaleLowerCase('pt-BR');

    return chamados.filter((chamado) => {
      const correspondePesquisa = !termo ||
        chamado.titulo.toLocaleLowerCase('pt-BR').includes(termo) ||
        chamado.solicitante.toLocaleLowerCase('pt-BR').includes(termo);
      const correspondePrioridade = filtroPrioridade === 'Todas' ||
        chamado.prioridade === filtroPrioridade;
      const correspondeStatus = filtroStatus === 'Todos' ||
        chamado.status === filtroStatus;

      return correspondePesquisa && correspondePrioridade && correspondeStatus;
    });
  }, [chamados, pesquisa, filtroPrioridade, filtroStatus]);

  function atualizarCampo(event) {
    const { name, value } = event.target;
    setFormulario((atual) => ({ ...atual, [name]: value }));
  }

  function limparFormulario() {
    setFormulario(FORMULARIO_INICIAL);
    setIdEmEdicao(null);
  }

  async function salvarChamado(event) {
    event.preventDefault();
    setSalvando(true);
    setErro('');
    setSucesso('');

    const payload = {
      titulo: formulario.titulo.trim(),
      solicitante: formulario.solicitante.trim(),
      descricao: formulario.descricao.trim(),
      prioridade: formulario.prioridade
    };

    try {
      const dados = await requisicaoApi(idEmEdicao ? `/${idEmEdicao}` : '', {
        method: idEmEdicao ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (idEmEdicao) {
        setChamados((atuais) => atuais.map((item) =>
          item.id === dados.chamado.id ? dados.chamado : item
        ));
      } else {
        setChamados((atuais) => [dados.chamado, ...atuais]);
      }

      setSucesso(dados.mensagem);
      limparFormulario();
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setSalvando(false);
    }
  }

  function editarChamado(chamado) {
    setIdEmEdicao(chamado.id);
    setFormulario({
      titulo: chamado.titulo,
      solicitante: chamado.solicitante,
      descricao: chamado.descricao,
      prioridade: chamado.prioridade
    });
    setErro('');
    setSucesso('');
    document.getElementById('formulario-chamado')?.scrollIntoView({ behavior: 'smooth' });
  }

  async function verDetalhes(id) {
    setAcaoEmAndamento(`detalhes-${id}`);
    setErro('');

    try {
      const chamado = await requisicaoApi(`/${id}`);
      setDetalhes(chamado);
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setAcaoEmAndamento(null);
    }
  }

  async function alternarStatus(chamado) {
    setAcaoEmAndamento(`status-${chamado.id}`);
    setErro('');
    setSucesso('');

    try {
      const dados = await requisicaoApi(`/${chamado.id}/status`, { method: 'PATCH' });
      setChamados((atuais) => atuais.map((item) =>
        item.id === chamado.id ? dados.chamado : item
      ));
      setSucesso(dados.mensagem);
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setAcaoEmAndamento(null);
    }
  }

  return (
    <div className="aplicacao">
      <header className="cabecalho">
        <div className="conteudo-cabecalho">
          <div className="marca">
            <h1>Help Desk</h1>
            <p>Suporte técnico</p>
          </div>
          <span className="cabecalho-contexto">Gestão de chamados</span>
        </div>
      </header>

      <main className="container">
        <section className="boas-vindas">
          <div>
            <h2>Chamados de suporte</h2>
            <p>Cadastre, acompanhe e atualize as solicitações de atendimento.</p>
          </div>
          <div className="data-atual">
            <span>Última atualização</span>
            <strong>{dataAtual}</strong>
          </div>
        </section>

        <section className="indicadores" aria-label="Indicadores dos chamados">
          <article className="indicador indicador-total">
            <span>Total de chamados</span>
            <strong>{indicadores.total}</strong>
          </article>
          <article className="indicador indicador-abertos">
            <span>Chamados abertos</span>
            <strong>{indicadores.abertos}</strong>
          </article>
          <article className="indicador indicador-resolvidos">
            <span>Chamados resolvidos</span>
            <strong>{indicadores.resolvidos}</strong>
          </article>
        </section>

        {erro && (
          <div className="mensagem mensagem-erro" role="alert">
            <span>{erro}</span>
            {!carregando && chamados.length === 0 && (
              <button type="button" onClick={carregarChamados}>Tentar novamente</button>
            )}
          </div>
        )}
        {sucesso && <div className="mensagem mensagem-sucesso" role="status">{sucesso}</div>}

        <section className="card formulario-card" id="formulario-chamado">
          <div className="titulo-card">
            <div>
              <h2>{idEmEdicao ? 'Editar chamado' : 'Abrir novo chamado'}</h2>
              <p>Informe os dados da solicitação de suporte.</p>
            </div>
            {idEmEdicao && <span className="modo-edicao">Modo de edição</span>}
          </div>

          <form onSubmit={salvarChamado}>
            <div className="grade-formulario">
              <div className="campo campo-titulo">
                <label htmlFor="titulo">Título do chamado</label>
                <input
                  id="titulo"
                  name="titulo"
                  value={formulario.titulo}
                  onChange={atualizarCampo}
                  placeholder="Ex.: Computador não inicia"
                  required
                />
              </div>
              <div className="campo">
                <label htmlFor="solicitante">Nome do solicitante</label>
                <input
                  id="solicitante"
                  name="solicitante"
                  value={formulario.solicitante}
                  onChange={atualizarCampo}
                  placeholder="Nome completo"
                  required
                />
              </div>
              <div className="campo">
                <label htmlFor="prioridade">Prioridade</label>
                <select
                  id="prioridade"
                  name="prioridade"
                  value={formulario.prioridade}
                  onChange={atualizarCampo}
                >
                  <option value="Baixa">Baixa</option>
                  <option value="Media">Média</option>
                  <option value="Alta">Alta</option>
                </select>
              </div>
              <div className="campo campo-descricao">
                <label htmlFor="descricao">Descrição do problema</label>
                <textarea
                  id="descricao"
                  name="descricao"
                  value={formulario.descricao}
                  onChange={atualizarCampo}
                  placeholder="Descreva o problema com o máximo de detalhes..."
                  rows="4"
                  required
                />
              </div>
            </div>

            <div className="acoes-formulario">
              <button className="botao botao-primario" type="submit" disabled={salvando}>
                {salvando ? 'Salvando...' : idEmEdicao ? 'Salvar alterações' : 'Abrir chamado'}
              </button>
              {idEmEdicao && (
                <button className="botao botao-secundario" type="button" onClick={limparFormulario}>
                  Cancelar edição
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="card lista-card">
          <div className="titulo-card titulo-listagem">
            <div>
              <h2>Chamados registrados</h2>
              <p>Consulte e gerencie os atendimentos cadastrados.</p>
            </div>
            <span className="contador-lista">{chamadosFiltrados.length} resultado(s)</span>
          </div>

          <div className="filtros">
            <div className="campo-pesquisa">
              <input
                type="search"
                value={pesquisa}
                onChange={(event) => setPesquisa(event.target.value)}
                placeholder="Pesquisar por título ou solicitante"
                aria-label="Pesquisar chamados"
              />
            </div>
            <select
              value={filtroPrioridade}
              onChange={(event) => setFiltroPrioridade(event.target.value)}
              aria-label="Filtrar por prioridade"
            >
              <option value="Todas">Todas as prioridades</option>
              <option value="Baixa">Baixa</option>
              <option value="Media">Média</option>
              <option value="Alta">Alta</option>
            </select>
            <select
              value={filtroStatus}
              onChange={(event) => setFiltroStatus(event.target.value)}
              aria-label="Filtrar por status"
            >
              <option value="Todos">Todos os status</option>
              <option value="Aberto">Aberto</option>
              <option value="Resolvido">Resolvido</option>
            </select>
          </div>

          {carregando ? (
            <div className="estado-lista">Carregando chamados...</div>
          ) : chamadosFiltrados.length === 0 ? (
            <div className="estado-lista estado-vazio">
              <strong>Nenhum chamado encontrado</strong>
              <p>{chamados.length ? 'Tente ajustar os filtros de pesquisa.' : 'Abra o primeiro chamado usando o formulário acima.'}</p>
            </div>
          ) : (
            <div className="tabela-responsiva">
              <table>
                <thead>
                  <tr>
                    <th>Título</th>
                    <th>Solicitante</th>
                    <th>Prioridade</th>
                    <th>Status</th>
                    <th>Data de abertura</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {chamadosFiltrados.map((chamado) => (
                    <tr key={chamado.id}>
                      <td data-label="Título"><strong className="titulo-chamado">{chamado.titulo}</strong></td>
                      <td data-label="Solicitante">{chamado.solicitante}</td>
                      <td data-label="Prioridade">
                        <span className={`etiqueta prioridade-${chamado.prioridade.toLowerCase()}`}>
                          {chamado.prioridade === 'Media' ? 'Média' : chamado.prioridade}
                        </span>
                      </td>
                      <td data-label="Status">
                        <span className={`etiqueta status-${chamado.status.toLowerCase()}`}>
                          {chamado.status}
                        </span>
                      </td>
                      <td data-label="Data de abertura">{formatarData(chamado.criado_em)}</td>
                      <td data-label="Ações">
                        <div className="acoes-tabela">
                          <button
                            type="button"
                            className="acao acao-detalhes"
                            onClick={() => verDetalhes(chamado.id)}
                            disabled={acaoEmAndamento === `detalhes-${chamado.id}`}
                          >
                            Ver detalhes
                          </button>
                          <button type="button" className="acao acao-editar" onClick={() => editarChamado(chamado)}>
                            Editar
                          </button>
                          <button
                            type="button"
                            className={`acao ${chamado.status === 'Aberto' ? 'acao-concluir' : 'acao-reabrir'}`}
                            onClick={() => alternarStatus(chamado)}
                            disabled={acaoEmAndamento === `status-${chamado.id}`}
                          >
                            {chamado.status === 'Aberto' ? 'Concluir' : 'Reabrir'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {detalhes && (
        <div className="modal-fundo" role="presentation" onMouseDown={() => setDetalhes(null)}>
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-cabecalho">
              <div>
                <p>Detalhes do chamado</p>
                <h2 id="titulo-modal">{detalhes.titulo}</h2>
              </div>
              <button className="fechar-modal" type="button" onClick={() => setDetalhes(null)}>Fechar</button>
            </div>
            <div className="modal-etiquetas">
              <span className={`etiqueta prioridade-${detalhes.prioridade.toLowerCase()}`}>
                Prioridade {detalhes.prioridade === 'Media' ? 'Média' : detalhes.prioridade}
              </span>
              <span className={`etiqueta status-${detalhes.status.toLowerCase()}`}>{detalhes.status}</span>
            </div>
            <dl className="detalhes-grade">
              <div><dt>Solicitante</dt><dd>{detalhes.solicitante}</dd></div>
              <div><dt>Data de abertura</dt><dd>{formatarData(detalhes.criado_em)}</dd></div>
              <div className="detalhe-id"><dt>Identificador</dt><dd>{detalhes.id}</dd></div>
              <div className="detalhe-descricao"><dt>Descrição</dt><dd>{detalhes.descricao}</dd></div>
            </dl>
          </section>
        </div>
      )}
    </div>
  );
}
