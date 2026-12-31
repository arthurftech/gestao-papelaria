import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  deleteField,
} from "firebase/firestore";

import { auth, db } from "../../services/firebase/firebase";
import "./Produtos.css";

function Produtos() {
  const [produtos, setProdutos] = useState([]);
  const [busca, setBusca] = useState("");

  const [modalAberto, setModalAberto] = useState(false);
  const [produtoEditando, setProdutoEditando] = useState(null);

  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("");
  const [descricao, setDescricao] = useState("");
  const [precoVenda, setPrecoVenda] = useState("");

  const [filtro, setFiltro] = useState("ativos");
  const [carregandoLista, setCarregandoLista] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  function obterColecaoProdutos() {
    const usuario = auth.currentUser;

    if (!usuario) {
      throw new Error("Usuário não autenticado.");
    }

    return collection(db, "papelarias", usuario.uid, "produtos");
  }

  async function carregarProdutos() {
    try {
      setCarregandoLista(true);
      setErro("");

      const consulta = await getDocs(obterColecaoProdutos());

      const lista = consulta.docs.map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }));

      setProdutos(lista);
    } catch (error) {
      console.error("Erro ao carregar produtos:", error);
      setErro("Não foi possível carregar os produtos.");
    } finally {
      setCarregandoLista(false);
    }
  }

  useEffect(() => {
    let ativo = true;

    async function iniciarCarregamento() {
      if (ativo) {
        await carregarProdutos();
      }
    }

    iniciarCarregamento();

    return () => {
      ativo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function limparFormulario() {
    setNome("");
    setCategoria("");
    setDescricao("");
    setPrecoVenda("");
    setProdutoEditando(null);
    setErro("");
  }

  function abrirCadastro() {
    limparFormulario();
    setMensagem("");
    setModalAberto(true);
  }

  function abrirEdicao(produto) {
    setProdutoEditando(produto);
    setNome(produto.nome || "");
    setCategoria(produto.categoria || "");
    setDescricao(produto.descricao || "");

    setPrecoVenda(
      produto.precoVendaCentavos != null
        ? (produto.precoVendaCentavos / 100).toFixed(2).replace(".", ",")
        : "",
    );

    setErro("");
    setMensagem("");
    setModalAberto(true);
  }

  function fecharModal() {
    if (salvando) return;

    setModalAberto(false);
    limparFormulario();
  }

  function converterPrecoParaCentavos(valor) {
    const valorLimpo = valor
      .trim()
      .replace(/\s/g, "")
      .replace(/\./g, "")
      .replace(",", ".");

    if (!/^\d+(\.\d{1,2})?$/.test(valorLimpo)) {
      return null;
    }

    const numero = Number(valorLimpo);

    if (!Number.isFinite(numero) || numero < 0) {
      return null;
    }

    return Math.round(numero * 100);
  }

  function formatarPreco(valorEmCentavos) {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format((valorEmCentavos || 0) / 100);
  }

  async function salvarProduto(event) {
    event.preventDefault();

    setErro("");
    setMensagem("");

    const nomeLimpo = nome.trim();
    const categoriaLimpa = categoria.trim();
    const descricaoLimpa = descricao.trim();

    if (!nomeLimpo) {
      setErro("Informe o nome do produto.");
      return;
    }

    if (!categoriaLimpa) {
      setErro("Informe a categoria do produto.");
      return;
    }

    if (!precoVenda.trim()) {
      setErro("Informe o preço de venda.");
      return;
    }

    const precoEmCentavos = converterPrecoParaCentavos(precoVenda);

    if (precoEmCentavos === null) {
      setErro("Informe um preço válido. Exemplo: 25,90.");
      return;
    }

    const dadosProduto = {
      nome: nomeLimpo,
      categoria: categoriaLimpa,
      descricao: descricaoLimpa,
      precoVendaCentavos: precoEmCentavos,
      atualizadoEm: new Date(),
    };

    try {
      setSalvando(true);

      if (produtoEditando) {
        const referencia = doc(
          db,
          "papelarias",
          auth.currentUser.uid,
          "produtos",
          produtoEditando.id,
        );

        await updateDoc(referencia, dadosProduto);
        setMensagem("Produto atualizado com sucesso.");
      } else {
        await addDoc(obterColecaoProdutos(), {
          ...dadosProduto,
          ativo: true,
          excluido: false,
          criadoEm: new Date(),
        });

        setMensagem("Produto cadastrado com sucesso.");
      }

      setModalAberto(false);
      limparFormulario();
      await carregarProdutos();
    } catch (error) {
      console.error("Erro ao salvar produto:", error);
      setErro("Não foi possível salvar o produto. Tente novamente.");
    } finally {
      setSalvando(false);
    }
  }

  async function alterarSituacao(produto) {
    try {
      setErro("");
      setMensagem("");

      const referencia = doc(
        db,
        "papelarias",
        auth.currentUser.uid,
        "produtos",
        produto.id,
      );

      await updateDoc(referencia, {
        ativo: !produto.ativo,
        atualizadoEm: new Date(),
      });

      setMensagem(
        produto.ativo
          ? "Produto inativado com sucesso."
          : "Produto ativado com sucesso.",
      );

      await carregarProdutos();
    } catch (error) {
      console.error("Erro ao alterar situação:", error);
      setErro("Não foi possível alterar a situação do produto.");
    }
  }

  async function excluirProduto(produto) {
    const confirmar = window.confirm(
      `Deseja excluir o produto "${produto.nome}"? Ele poderá ser restaurado depois.`,
    );

    if (!confirmar) return;

    try {
      setErro("");
      setMensagem("");

      const referencia = doc(
        db,
        "papelarias",
        auth.currentUser.uid,
        "produtos",
        produto.id,
      );

      await updateDoc(referencia, {
        excluido: true,
        dataExclusao: new Date(),
        atualizadoEm: new Date(),
      });

      setMensagem("Produto enviado para a lixeira.");
      await carregarProdutos();
    } catch (error) {
      console.error("Erro ao excluir produto:", error);
      setErro("Não foi possível excluir o produto.");
    }
  }

  async function restaurarProduto(produto) {
    try {
      setErro("");
      setMensagem("");

      const referencia = doc(
        db,
        "papelarias",
        auth.currentUser.uid,
        "produtos",
        produto.id,
      );

      await updateDoc(referencia, {
        excluido: false,
        atualizadoEm: new Date(),
        dataExclusao: deleteField(),
      });

      setMensagem("Produto restaurado com sucesso.");
      await carregarProdutos();
    } catch (error) {
      console.error("Erro ao restaurar produto:", error);
      setErro("Não foi possível restaurar o produto.");
    }
  }

  const produtosFiltrados = produtos.filter((produto) => {
    const nomeProduto = (produto.nome || "").toLowerCase();
    const termo = busca.toLowerCase().trim();

    const correspondeBusca = nomeProduto.includes(termo);

    if (filtro === "ativos") {
      return (
        correspondeBusca && produto.ativo === true && produto.excluido !== true
      );
    }

    if (filtro === "inativos") {
      return (
        correspondeBusca && produto.ativo === false && produto.excluido !== true
      );
    }

    if (filtro === "excluidos") {
      return correspondeBusca && produto.excluido === true;
    }

    return correspondeBusca && produto.excluido !== true;
  });

  const totalAtivos = produtos.filter(
    (produto) => produto.ativo === true && produto.excluido !== true,
  ).length;

  const totalInativos = produtos.filter(
    (produto) => produto.ativo === false && produto.excluido !== true,
  ).length;

  const totalExcluidos = produtos.filter(
    (produto) => produto.excluido === true,
  ).length;

  return (
    <div className="produtos-page">
      <div className="produtos-header">
        <div>
          <h2>Produtos</h2>
          <p>Cadastre e organize os produtos da sua papelaria.</p>
        </div>

        <button
          type="button"
          className="produto-novo-btn"
          onClick={abrirCadastro}
        >
          <i className="pi pi-plus"></i>
          Novo produto
        </button>
      </div>

      <div className="produtos-resumo">
        <div className="produto-resumo-card">
          <span>Produtos ativos</span>
          <strong>{totalAtivos}</strong>
        </div>

        <div className="produto-resumo-card">
          <span>Produtos inativos</span>
          <strong>{totalInativos}</strong>
        </div>

        <div className="produto-resumo-card">
          <span>Na lixeira</span>
          <strong>{totalExcluidos}</strong>
        </div>
      </div>

      {mensagem && (
        <div className="produto-alerta produto-alerta-sucesso" role="status">
          <i className="pi pi-check-circle"></i>
          {mensagem}
          <button
            type="button"
            onClick={() => setMensagem("")}
            aria-label="Fechar mensagem"
          >
            ×
          </button>
        </div>
      )}

      {erro && !modalAberto && (
        <div className="produto-alerta produto-alerta-erro" role="alert">
          <i className="pi pi-exclamation-circle"></i>
          {erro}
          <button
            type="button"
            onClick={() => setErro("")}
            aria-label="Fechar mensagem"
          >
            ×
          </button>
        </div>
      )}

      <section className="produtos-lista-panel">
        <div className="produtos-lista-topo">
          <div className="produtos-filtros">
            <button
              type="button"
              className={
                filtro === "ativos" ? "produto-filtro ativo" : "produto-filtro"
              }
              onClick={() => setFiltro("ativos")}
            >
              Ativos
              <span>{totalAtivos}</span>
            </button>

            <button
              type="button"
              className={
                filtro === "inativos"
                  ? "produto-filtro ativo"
                  : "produto-filtro"
              }
              onClick={() => setFiltro("inativos")}
            >
              Inativos
              <span>{totalInativos}</span>
            </button>

            <button
              type="button"
              className={
                filtro === "excluidos"
                  ? "produto-filtro ativo"
                  : "produto-filtro"
              }
              onClick={() => setFiltro("excluidos")}
            >
              Lixeira
              <span>{totalExcluidos}</span>
            </button>
          </div>

          <div className="produto-busca">
            <i className="pi pi-search"></i>
            <input
              type="search"
              placeholder="Buscar produto..."
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
            />
          </div>
        </div>

        {carregandoLista ? (
          <div className="produtos-estado">
            <i className="pi pi-spin pi-spinner"></i>
            Carregando produtos...
          </div>
        ) : produtosFiltrados.length === 0 ? (
          <div className="produtos-estado">
            <i className="pi pi-box"></i>
            <strong>Nenhum produto encontrado</strong>
            <span>
              {busca
                ? "Tente pesquisar com outro nome."
                : "Cadastre seu primeiro produto para começar."}
            </span>
          </div>
        ) : (
          <div className="produtos-tabela-wrapper">
            <table className="produtos-tabela">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Categoria</th>
                  <th>Preço de venda</th>
                  <th>Situação</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {produtosFiltrados.map((produto) => (
                  <tr key={produto.id}>
                    <td>
                      <div className="produto-nome-celula">
                        <strong>{produto.nome}</strong>
                        {produto.descricao && <span>{produto.descricao}</span>}
                      </div>
                    </td>

                    <td>{produto.categoria || "—"}</td>

                    <td className="produto-preco">
                      {formatarPreco(produto.precoVendaCentavos)}
                    </td>

                    <td>
                      {produto.excluido ? (
                        <span className="produto-status excluido">
                          Excluído
                        </span>
                      ) : produto.ativo ? (
                        <span className="produto-status ativo">Ativo</span>
                      ) : (
                        <span className="produto-status inativo">Inativo</span>
                      )}
                    </td>

                    <td>
                      <div className="produto-acoes">
                        {produto.excluido ? (
                          <button
                            type="button"
                            className="produto-acao restaurar"
                            title="Restaurar produto"
                            onClick={() => restaurarProduto(produto)}
                          >
                            <i className="pi pi-replay"></i>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="produto-acao editar"
                              title="Editar produto"
                              onClick={() => abrirEdicao(produto)}
                            >
                              <i className="pi pi-pencil"></i>
                            </button>

                            <button
                              type="button"
                              className="produto-acao situacao"
                              title={
                                produto.ativo
                                  ? "Inativar produto"
                                  : "Ativar produto"
                              }
                              onClick={() => alterarSituacao(produto)}
                            >
                              <i
                                className={
                                  produto.ativo ? "pi pi-ban" : "pi pi-check"
                                }
                              ></i>
                            </button>

                            <button
                              type="button"
                              className="produto-acao excluir"
                              title="Excluir produto"
                              onClick={() => excluirProduto(produto)}
                            >
                              <i className="pi pi-trash"></i>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalAberto && (
        <div className="produto-modal-overlay" onClick={fecharModal}>
          <section
            className="produto-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="produto-modal-titulo"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="produto-modal-header">
              <div>
                <span>CADASTRO DE PRODUTOS</span>
                <h3 id="produto-modal-titulo">
                  {produtoEditando ? "Editar produto" : "Novo produto"}
                </h3>
              </div>

              <button
                type="button"
                className="produto-modal-fechar"
                onClick={fecharModal}
                disabled={salvando}
                aria-label="Fechar"
              >
                ×
              </button>
            </div>

            <form onSubmit={salvarProduto}>
              <div className="produto-modal-body">
                <div className="produto-form-campo">
                  <label htmlFor="produto-nome">Nome do produto *</label>
                  <input
                    id="produto-nome"
                    type="text"
                    placeholder="Ex.: Caixa personalizada"
                    value={nome}
                    onChange={(event) => setNome(event.target.value)}
                    maxLength={100}
                    required
                  />
                </div>

                <div className="produto-form-campo">
                  <label htmlFor="produto-categoria">Categoria *</label>
                  <input
                    id="produto-categoria"
                    type="text"
                    placeholder="Ex.: Papelaria personalizada"
                    value={categoria}
                    onChange={(event) => setCategoria(event.target.value)}
                    maxLength={60}
                    required
                  />
                </div>

                <div className="produto-form-campo">
                  <label htmlFor="produto-preco">Preço de venda (R$) *</label>
                  <input
                    id="produto-preco"
                    type="text"
                    inputMode="decimal"
                    placeholder="Ex.: 25,90"
                    value={precoVenda}
                    onChange={(event) => setPrecoVenda(event.target.value)}
                    required
                  />
                </div>

                <div className="produto-form-campo">
                  <label htmlFor="produto-descricao">Descrição</label>
                  <textarea
                    id="produto-descricao"
                    placeholder="Descreva os detalhes do produto..."
                    value={descricao}
                    onChange={(event) => setDescricao(event.target.value)}
                    rows={4}
                    maxLength={500}
                  ></textarea>
                </div>

                {erro && (
                  <div
                    className="produto-alerta produto-alerta-erro"
                    role="alert"
                  >
                    <i className="pi pi-exclamation-circle"></i>
                    {erro}
                  </div>
                )}
              </div>

              <div className="produto-modal-footer">
                <button
                  type="button"
                  className="produto-cancelar-btn"
                  onClick={fecharModal}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="produto-salvar-btn"
                  disabled={salvando}
                >
                  {salvando
                    ? "Salvando..."
                    : produtoEditando
                      ? "Salvar alterações"
                      : "Cadastrar produto"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default Produtos;
