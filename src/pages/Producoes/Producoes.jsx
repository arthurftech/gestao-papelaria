import { useCallback, useEffect, useState } from "react";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  doc,
} from "firebase/firestore";

import { auth, db } from "../../services/firebase/firebase";
import "./Producoes.css";

const STATUS_PRODUCAO = [
  { valor: "aguardando", texto: "Aguardando" },
  { valor: "em_producao", texto: "Em produção" },
  { valor: "concluida", texto: "Concluída" },
  { valor: "cancelada", texto: "Cancelada" },
];

function formatarData(data) {
  if (!data) return "-";

  const partes = data.split("-");

  if (partes.length !== 3) return data;

  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

// eslint-disable-next-line no-unused-vars
function obterTextoStatus(status) {
  const encontrado = STATUS_PRODUCAO.find((item) => item.valor === status);

  return encontrado ? encontrado.texto : status;
}

function formatarTelefone(telefone) {
  if (!telefone) return "";

  const numeros = telefone.replace(/\D/g, "");

  if (numeros.length === 11) {
    return numeros.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
  }

  if (numeros.length === 10) {
    return numeros.replace(/^(\d{2})(\d{4})(\d{4})$/, "($1) $2-$3");
  }

  return telefone;
}

function Producoes() {
  const [producoes, setProducoes] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [produtos, setProdutos] = useState([]);

  const [buscaProducao, setBuscaProducao] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("todos");

  const [modalAberto, setModalAberto] = useState(false);
  const [producaoEditando, setProducaoEditando] = useState(null);

  const [clienteId, setClienteId] = useState("");
  const [produtoId, setProdutoId] = useState("");
  const [quantidade, setQuantidade] = useState("1");
  const [dataInicio, setDataInicio] = useState("");
  const [previsaoConclusao, setPrevisaoConclusao] = useState("");
  const [status, setStatus] = useState("aguardando");
  const [observacoes, setObservacoes] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const obterCaminho = useCallback(() => {
    const usuario = auth.currentUser;

    if (!usuario) {
      throw new Error("Usuário não autenticado.");
    }

    return ["papelarias", usuario.uid];
  }, []);

  const carregarDados = useCallback(async () => {
    try {
      setCarregando(true);
      setErro("");

      const caminho = obterCaminho();

      const [clientesSnapshot, produtosSnapshot, producoesSnapshot] =
        await Promise.all([
          getDocs(collection(db, ...caminho, "clientes")),
          getDocs(collection(db, ...caminho, "produtos")),
          getDocs(collection(db, ...caminho, "producoes")),
        ]);

      const clientesCarregados = clientesSnapshot.docs.map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }));

      const produtosCarregados = produtosSnapshot.docs.map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }));

      const producoesCarregadas = producoesSnapshot.docs.map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }));

      setClientes(
        clientesCarregados.filter(
          (cliente) => cliente.ativo !== false && cliente.excluido !== true,
        ),
      );

      setProdutos(
        produtosCarregados.filter(
          (produto) => produto.ativo !== false && produto.excluido !== true,
        ),
      );

      setProducoes(
        producoesCarregadas
          .filter((producao) => producao.excluido !== true)
          .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || "")),
      );
    } catch (error) {
      console.error("Erro ao carregar produções:", error);
      setErro("Não foi possível carregar os dados.");
    } finally {
      setCarregando(false);
    }
  }, [obterCaminho]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregarDados();
  }, [carregarDados]);

  function limparFormulario() {
    setProducaoEditando(null);
    setClienteId("");
    setProdutoId("");
    setQuantidade("1");
    setDataInicio("");
    setPrevisaoConclusao("");
    setStatus("aguardando");
    setObservacoes("");
    setErro("");
  }

  function abrirCadastro() {
    limparFormulario();
    setMensagem("");
    setModalAberto(true);
  }

  function fecharModal() {
    if (salvando) return;

    setModalAberto(false);
    limparFormulario();
  }

  function abrirEdicao(producao) {
    setProducaoEditando(producao);

    setClienteId(producao.clienteId || "");
    setProdutoId(producao.produtoId || "");
    setQuantidade(String(producao.quantidade || 1));
    setDataInicio(producao.dataInicio || "");
    setPrevisaoConclusao(producao.previsaoConclusao || "");
    setStatus(producao.status || "aguardando");
    setObservacoes(producao.observacoes || "");

    setErro("");
    setMensagem("");
    setModalAberto(true);
  }

  async function salvarProducao(event) {
    event.preventDefault();

    try {
      setSalvando(true);
      setErro("");
      setMensagem("");

      const caminho = obterCaminho();

      const clienteSelecionado = clientes.find(
        (cliente) => cliente.id === clienteId,
      );

      const produtoSelecionado = produtos.find(
        (produto) => produto.id === produtoId,
      );

      if (!clienteSelecionado) {
        setErro("Selecione um cliente válido.");
        return;
      }

      if (!produtoSelecionado) {
        setErro("Selecione um produto válido.");
        return;
      }

      const quantidadeNumerica = Number(quantidade);

      if (!Number.isInteger(quantidadeNumerica) || quantidadeNumerica <= 0) {
        setErro("Informe uma quantidade inteira maior que zero.");
        return;
      }

      if (dataInicio && previsaoConclusao && previsaoConclusao < dataInicio) {
        setErro("A previsão de conclusão não pode ser anterior ao início.");
        return;
      }

      const dadosProducao = {
        clienteId: clienteSelecionado.id,
        clienteNome: clienteSelecionado.nome,
        clienteTelefone: clienteSelecionado.telefone || "",

        produtoId: produtoSelecionado.id,
        produtoNome: produtoSelecionado.nome,
        precoVendaCentavos: produtoSelecionado.precoVendaCentavos || 0,

        quantidade: quantidadeNumerica,
        dataInicio,
        previsaoConclusao,
        status,
        observacoes: observacoes.trim(),

        atualizadoEm: new Date().toISOString(),
      };

      if (producaoEditando) {
        await updateDoc(
          doc(db, ...caminho, "producoes", producaoEditando.id),
          dadosProducao,
        );

        setMensagem("Produção atualizada com sucesso.");
      } else {
        await addDoc(collection(db, ...caminho, "producoes"), {
          ...dadosProducao,
          criadoEm: new Date().toISOString(),
          excluido: false,
        });

        setMensagem("Produção cadastrada com sucesso.");
      }

      setModalAberto(false);
      limparFormulario();

      await carregarDados();
    } catch (error) {
      console.error("Erro ao salvar produção:", error);
      setErro("Não foi possível salvar a produção.");
    } finally {
      setSalvando(false);
    }
  }

  async function atualizarStatus(producao, novoStatus) {
    try {
      const caminho = obterCaminho();

      await updateDoc(doc(db, ...caminho, "producoes", producao.id), {
        status: novoStatus,
        atualizadoEm: new Date().toISOString(),
      });

      setMensagem("Status atualizado com sucesso.");
      await carregarDados();
    } catch (error) {
      console.error("Erro ao atualizar status:", error);
      setErro("Não foi possível atualizar o status.");
    }
  }

  const producoesFiltradas = producoes.filter((producao) => {
    const termo = buscaProducao.toLowerCase().trim();

    const correspondeBusca =
      !termo ||
      (producao.clienteNome || "").toLowerCase().includes(termo) ||
      (producao.clienteTelefone || "").includes(termo) ||
      (producao.produtoNome || "").toLowerCase().includes(termo);

    const correspondeStatus =
      filtroStatus === "todos" || producao.status === filtroStatus;

    return correspondeBusca && correspondeStatus;
  });

  return (
    <div className="producoes-container">
      <div className="producoes-cabecalho">
        <div>
          <h1>Produções</h1>
          <p>Gerencie as produções dos seus pedidos.</p>
        </div>

        <button
          type="button"
          className="producao-botao-principal"
          onClick={abrirCadastro}
        >
          <i className="pi pi-plus"></i>
          Nova produção
        </button>
      </div>

      {mensagem && <div className="producao-mensagem sucesso">{mensagem}</div>}

      {erro && !modalAberto && (
        <div className="producao-mensagem erro">{erro}</div>
      )}

      <div className="producoes-filtros">
        <div className="producao-busca">
          <i className="pi pi-search"></i>

          <input
            type="text"
            placeholder="Buscar por cliente, telefone ou produto..."
            value={buscaProducao}
            onChange={(event) => setBuscaProducao(event.target.value)}
          />
        </div>

        <select
          value={filtroStatus}
          onChange={(event) => setFiltroStatus(event.target.value)}
        >
          <option value="todos">Todos os status</option>

          {STATUS_PRODUCAO.map((item) => (
            <option key={item.valor} value={item.valor}>
              {item.texto}
            </option>
          ))}
        </select>
      </div>

      {carregando ? (
        <div className="producao-carregando">Carregando produções...</div>
      ) : producoesFiltradas.length === 0 ? (
        <div className="producao-vazio">
          <i className="pi pi-list"></i>
          <h3>Nenhuma produção encontrada</h3>
          <p>Cadastre uma produção para começar.</p>
        </div>
      ) : (
        <div className="producao-tabela-container">
          <table className="producao-tabela">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Produto</th>
                <th>Quantidade</th>
                <th>Início</th>
                <th>Previsão</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>

            <tbody>
              {producoesFiltradas.map((producao) => (
                <tr key={producao.id}>
                  <td>
                    <strong>{producao.clienteNome}</strong>
                    <small>{formatarTelefone(producao.clienteTelefone)}</small>
                  </td>

                  <td>{producao.produtoNome}</td>

                  <td>{producao.quantidade}</td>

                  <td>{formatarData(producao.dataInicio)}</td>

                  <td>{formatarData(producao.previsaoConclusao)}</td>

                  <td>
                    <select
                      className={`producao-status status-${producao.status}`}
                      value={producao.status}
                      onChange={(event) =>
                        atualizarStatus(producao, event.target.value)
                      }
                    >
                      {STATUS_PRODUCAO.map((item) => (
                        <option key={item.valor} value={item.valor}>
                          {item.texto}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="producao-acao"
                      title="Editar produção"
                      onClick={() => abrirEdicao(producao)}
                    >
                      <i className="pi pi-pencil"></i>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalAberto && (
        <div className="producao-modal-overlay">
          <div className="producao-modal">
            <div className="producao-modal-cabecalho">
              <div>
                <h2>
                  {producaoEditando ? "Editar produção" : "Nova produção"}
                </h2>

                <p>Preencha as informações da produção.</p>
              </div>

              <button
                type="button"
                onClick={fecharModal}
                disabled={salvando}
                className="producao-modal-fechar"
              >
                <i className="pi pi-times"></i>
              </button>
            </div>

            <form onSubmit={salvarProducao}>
              <div className="producao-form-campo">
                <label htmlFor="producao-cliente">Cliente *</label>

                <select
                  id="producao-cliente"
                  value={clienteId}
                  onChange={(event) => setClienteId(event.target.value)}
                  required
                >
                  <option value="">Selecione um cliente</option>

                  {clientes.map((cliente) => (
                    <option key={cliente.id} value={cliente.id}>
                      {cliente.nome} - {cliente.telefone || "Sem telefone"}
                    </option>
                  ))}
                </select>

                {clientes.length === 0 && (
                  <small>
                    Nenhum cliente ativo cadastrado. Cadastre um cliente antes
                    de criar uma produção.
                  </small>
                )}
              </div>

              <div className="producao-form-campo">
                <label htmlFor="producao-produto">Produto *</label>

                <select
                  id="producao-produto"
                  value={produtoId}
                  onChange={(event) => setProdutoId(event.target.value)}
                  required
                >
                  <option value="">Selecione um produto</option>

                  {produtos.map((produto) => (
                    <option key={produto.id} value={produto.id}>
                      {produto.nome}
                    </option>
                  ))}
                </select>

                {produtos.length === 0 && (
                  <small>
                    Nenhum produto ativo cadastrado. Cadastre um produto antes
                    de criar uma produção.
                  </small>
                )}
              </div>

              <div className="producao-form-linha">
                <div className="producao-form-campo">
                  <label htmlFor="producao-quantidade">Quantidade *</label>

                  <input
                    id="producao-quantidade"
                    type="number"
                    min="1"
                    step="1"
                    value={quantidade}
                    onChange={(event) => setQuantidade(event.target.value)}
                    required
                  />
                </div>

                <div className="producao-form-campo">
                  <label htmlFor="producao-status">Status</label>

                  <select
                    id="producao-status"
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                  >
                    {STATUS_PRODUCAO.map((item) => (
                      <option key={item.valor} value={item.valor}>
                        {item.texto}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="producao-form-linha">
                <div className="producao-form-campo">
                  <label htmlFor="producao-inicio">Data de início</label>

                  <input
                    id="producao-inicio"
                    type="date"
                    value={dataInicio}
                    onChange={(event) => setDataInicio(event.target.value)}
                  />
                </div>

                <div className="producao-form-campo">
                  <label htmlFor="producao-previsao">
                    Previsão de conclusão
                  </label>

                  <input
                    id="producao-previsao"
                    type="date"
                    value={previsaoConclusao}
                    onChange={(event) =>
                      setPrevisaoConclusao(event.target.value)
                    }
                  />
                </div>
              </div>

              <div className="producao-form-campo">
                <label htmlFor="producao-observacoes">Observações</label>

                <textarea
                  id="producao-observacoes"
                  rows="3"
                  value={observacoes}
                  onChange={(event) => setObservacoes(event.target.value)}
                  placeholder="Informações adicionais sobre a produção..."
                />
              </div>

              {erro && <div className="producao-mensagem erro">{erro}</div>}

              <div className="producao-modal-acoes">
                <button
                  type="button"
                  className="producao-botao-secundario"
                  onClick={fecharModal}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="producao-botao-principal"
                  disabled={salvando}
                >
                  {salvando
                    ? "Salvando..."
                    : producaoEditando
                      ? "Salvar alterações"
                      : "Cadastrar produção"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Producoes;
