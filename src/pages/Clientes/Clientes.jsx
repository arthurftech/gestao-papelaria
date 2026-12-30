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
import "./Clientes.css";

function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [clientesExcluidos, setClientesExcluidos] = useState([]);
  const [busca, setBusca] = useState("");
  const [modalAberto, setModalAberto] = useState(false);
  const [clienteEditando, setClienteEditando] = useState(null);
  const [carregandoLista, setCarregandoLista] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const formularioInicial = {
    nome: "",
    telefone: "",
    email: "",
    endereco: "",
    observacoes: "",
  };

  const [formulario, setFormulario] = useState(formularioInicial);

  function obterColecaoClientes() {
    const usuario = auth.currentUser;

    if (!usuario) {
      throw new Error("Usuário não autenticado. Faça login novamente.");
    }

    return collection(db, "papelarias", usuario.uid, "clientes");
  }

  // Carregar clientes do Firebase
  useEffect(() => {
    async function carregarClientes() {
      try {
        setCarregandoLista(true);
        setErro("");

        const colecao = obterColecaoClientes();
        const resultado = await getDocs(colecao);

        const lista = resultado.docs.map((documento) => ({
          id: documento.id,
          ...documento.data(),
        }));

        setClientes(lista.filter((cliente) => !cliente.excluido));
        setClientesExcluidos(lista.filter((cliente) => cliente.excluido));
      } catch (error) {
        console.error("Erro ao carregar clientes:", error);
        setErro(
          "Não foi possível carregar os clientes. Verifique sua conexão e as permissões do Firebase.",
        );
      } finally {
        setCarregandoLista(false);
      }
    }

    carregarClientes();
  }, []);

  // Formatar telefone
  function formatarTelefone(valor) {
    const numeros = valor.replace(/\D/g, "").slice(0, 11);

    if (numeros.length <= 2) {
      return numeros.length > 0 ? `(${numeros}` : "";
    }

    if (numeros.length <= 7) {
      return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;
    }

    if (numeros.length <= 10) {
      return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 6)}-${numeros.slice(6)}`;
    }

    return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
  }

  function abrirCadastro() {
    setClienteEditando(null);
    setFormulario({ ...formularioInicial });
    setErro("");
    setModalAberto(true);
  }

  function editarCliente(cliente) {
    setClienteEditando(cliente);

    setFormulario({
      nome: cliente.nome || "",
      telefone: cliente.telefone || "",
      email: cliente.email || "",
      endereco: cliente.endereco || "",
      observacoes: cliente.observacoes || "",
    });

    setErro("");
    setModalAberto(true);
  }

  // Salvar cliente no Firestore
  async function salvarCliente(event) {
    event.preventDefault();

    const telefoneNumeros = formulario.telefone.replace(/\D/g, "");

    if (!formulario.nome.trim()) {
      alert("Informe o nome do cliente.");
      return;
    }

    if (!telefoneNumeros) {
      alert("Informe o telefone do cliente.");
      return;
    }

    if (telefoneNumeros.length < 10 || telefoneNumeros.length > 11) {
      alert("Informe um telefone válido com DDD.");
      return;
    }

    const dadosCliente = {
      ...formulario,
      nome: formulario.nome.trim(),
      telefone: formatarTelefone(telefoneNumeros),
    };

    try {
      setSalvando(true);
      setErro("");

      const colecao = obterColecaoClientes();

      if (clienteEditando) {
        const referencia = doc(
          db,
          "papelarias",
          auth.currentUser.uid,
          "clientes",
          clienteEditando.id,
        );

        await updateDoc(referencia, dadosCliente);

        setClientes((lista) =>
          lista.map((cliente) =>
            cliente.id === clienteEditando.id
              ? { ...cliente, ...dadosCliente }
              : cliente,
          ),
        );
      } else {
        const novoDocumento = await addDoc(colecao, {
          ...dadosCliente,
          ativo: true,
          excluido: false,
          dataCadastro: new Date().toISOString(),
        });

        setClientes((lista) => [
          ...lista,
          {
            id: novoDocumento.id,
            ...dadosCliente,
            ativo: true,
            excluido: false,
            dataCadastro: new Date().toISOString(),
          },
        ]);
      }

      fecharModal();
    } catch (error) {
      console.error("Erro ao salvar cliente:", error);
      setErro(
        "Não foi possível salvar o cliente. Verifique sua conexão e as permissões do Firebase.",
      );
      alert(
        "Erro ao salvar cliente. Abra o Console do navegador para ver os detalhes.",
      );
    } finally {
      setSalvando(false);
    }
  }

  function fecharModal() {
    setModalAberto(false);
    setClienteEditando(null);
    setFormulario({ ...formularioInicial });
  }

  // Inativar cliente
  async function inativarCliente(id) {
    if (!window.confirm("Deseja realmente inativar este cliente?")) return;

    try {
      const referencia = doc(
        db,
        "papelarias",
        auth.currentUser.uid,
        "clientes",
        id,
      );

      await updateDoc(referencia, { ativo: false });

      setClientes((lista) =>
        lista.map((cliente) =>
          cliente.id === id ? { ...cliente, ativo: false } : cliente,
        ),
      );
    } catch (error) {
      console.error("Erro ao inativar cliente:", error);
      alert("Não foi possível inativar o cliente.");
    }
  }

  // Ativar cliente
  async function ativarCliente(id) {
    if (!window.confirm("Deseja reativar este cliente?")) return;

    try {
      const referencia = doc(
        db,
        "papelarias",
        auth.currentUser.uid,
        "clientes",
        id,
      );

      await updateDoc(referencia, { ativo: true });

      setClientes((lista) =>
        lista.map((cliente) =>
          cliente.id === id ? { ...cliente, ativo: true } : cliente,
        ),
      );
    } catch (error) {
      console.error("Erro ao ativar cliente:", error);
      alert("Não foi possível ativar o cliente.");
    }
  }

  // Exclusão lógica
  async function excluirCliente(id) {
    if (
      !window.confirm(
        "Deseja excluir este cliente? Você poderá restaurá-lo depois.",
      )
    )
      return;

    try {
      const referencia = doc(
        db,
        "papelarias",
        auth.currentUser.uid,
        "clientes",
        id,
      );
      const dataExclusao = new Date().toISOString();

      await updateDoc(referencia, {
        excluido: true,
        dataExclusao,
      });

      const cliente = clientes.find((item) => item.id === id);

      if (!cliente) return;

      setClientes((lista) => lista.filter((item) => item.id !== id));

      setClientesExcluidos((lista) => [
        ...lista,
        { ...cliente, excluido: true, dataExclusao },
      ]);
    } catch (error) {
      console.error("Erro ao excluir cliente:", error);
      alert("Não foi possível excluir o cliente.");
    }
  }

  // Restaurar cliente
  async function restaurarCliente(id) {
    if (!window.confirm("Deseja restaurar este cliente?")) return;

    try {
      const referencia = doc(
        db,
        "papelarias",
        auth.currentUser.uid,
        "clientes",
        id,
      );

      await updateDoc(referencia, {
        excluido: false,
        dataExclusao: deleteField(),
      });

      const cliente = clientesExcluidos.find((item) => item.id === id);

      if (!cliente) return;

      // const { dataExclusao, ...dadosRestaurados } = cliente;
      const dadosRestaurados = { ...cliente };
      delete dadosRestaurados.dataExclusao;

      setClientes((lista) => [
        ...lista,
        { ...dadosRestaurados, excluido: false },
      ]);

      setClientesExcluidos((lista) => lista.filter((item) => item.id !== id));

      alert("Cliente restaurado com sucesso!");
    } catch (error) {
      console.error("Erro ao restaurar cliente:", error);
      alert("Não foi possível restaurar o cliente.");
    }
  }

  const clientesFiltrados = clientes.filter((cliente) =>
    `${cliente.nome} ${cliente.telefone}`
      .toLowerCase()
      .includes(busca.toLowerCase()),
  );

  const excluidosFiltrados = clientesExcluidos.filter((cliente) =>
    `${cliente.nome} ${cliente.telefone}`
      .toLowerCase()
      .includes(busca.toLowerCase()),
  );

  return (
    <div className="clientes-page">
      <div className="clientes-header">
        <div>
          <h2>Clientes</h2>
          <p>Gerencie os clientes da sua papelaria.</p>
        </div>

        <button
          type="button"
          className="btn-novo-cliente"
          onClick={abrirCadastro}
          disabled={carregandoLista}
        >
          <i className="pi pi-plus"></i>
          Novo cliente
        </button>
      </div>

      {erro && (
        <div
          style={{
            padding: "12px",
            marginBottom: "15px",
            color: "#b42318",
            background: "#feeceb",
            borderRadius: "8px",
          }}
        >
          {erro}
        </div>
      )}

      <div className="clientes-filtros">
        <div className="campo-busca">
          <i className="pi pi-search"></i>
          <input
            type="text"
            placeholder="Buscar por nome ou telefone..."
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />
        </div>
      </div>

      <div className="clientes-tabela">
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Telefone</th>
              <th>E-mail</th>
              <th>Situação</th>
              <th>Ações</th>
            </tr>
          </thead>

          <tbody>
            {carregandoLista ? (
              <tr>
                <td colSpan="5" className="sem-clientes">
                  Carregando clientes...
                </td>
              </tr>
            ) : (
              clientesFiltrados.map((cliente) => (
                <tr key={cliente.id}>
                  <td>{cliente.nome}</td>
                  <td>{cliente.telefone || "-"}</td>
                  <td>{cliente.email || "-"}</td>
                  <td>
                    <span
                      className={
                        cliente.ativo ? "status-ativo" : "status-inativo"
                      }
                    >
                      {cliente.ativo ? "Ativo" : "Inativo"}
                    </span>
                  </td>
                  <td>
                    <div className="acoes-cliente">
                      <button
                        type="button"
                        title="Editar cliente"
                        onClick={() => editarCliente(cliente)}
                      >
                        <i className="pi pi-pencil"></i>
                      </button>

                      {cliente.ativo ? (
                        <button
                          type="button"
                          title="Inativar cliente"
                          onClick={() => inativarCliente(cliente.id)}
                        >
                          <i className="pi pi-ban"></i>
                        </button>
                      ) : (
                        <button
                          type="button"
                          title="Ativar cliente"
                          onClick={() => ativarCliente(cliente.id)}
                        >
                          <i className="pi pi-check-circle"></i>
                        </button>
                      )}

                      <button
                        type="button"
                        title="Excluir cliente"
                        onClick={() => excluirCliente(cliente.id)}
                      >
                        <i className="pi pi-trash"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}

            {!carregandoLista && clientesFiltrados.length === 0 && (
              <tr>
                <td colSpan="5" className="sem-clientes">
                  Nenhum cliente cadastrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="clientes-tabela" style={{ marginTop: "30px" }}>
        <div style={{ padding: "20px 20px 10px" }}>
          <h3 style={{ color: "#17243a", fontSize: "17px" }}>
            <i className="pi pi-trash"></i> Clientes excluídos (
            {clientesExcluidos.length})
          </h3>

          <p style={{ color: "#8994a5", fontSize: "13px", marginTop: "6px" }}>
            Você pode restaurar os clientes removidos da lista principal.
          </p>
        </div>

        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Telefone</th>
              <th>E-mail</th>
              <th>Excluído em</th>
              <th>Ações</th>
            </tr>
          </thead>

          <tbody>
            {excluidosFiltrados.map((cliente) => (
              <tr key={cliente.id}>
                <td>{cliente.nome}</td>
                <td>{cliente.telefone || "-"}</td>
                <td>{cliente.email || "-"}</td>
                <td>
                  {cliente.dataExclusao
                    ? new Date(cliente.dataExclusao).toLocaleDateString("pt-BR")
                    : "-"}
                </td>
                <td>
                  <div className="acoes-cliente">
                    <button
                      type="button"
                      title="Restaurar cliente"
                      onClick={() => restaurarCliente(cliente.id)}
                    >
                      <i className="pi pi-replay"></i>
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {excluidosFiltrados.length === 0 && (
              <tr>
                <td colSpan="5" className="sem-clientes">
                  Nenhum cliente excluído.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalAberto && (
        <div className="modal-overlay">
          <div className="modal-cliente">
            <div className="modal-header">
              <h3>{clienteEditando ? "Editar cliente" : "Novo cliente"}</h3>
              <button type="button" onClick={fecharModal}>
                ×
              </button>
            </div>

            <form onSubmit={salvarCliente}>
              <label>Nome completo *</label>
              <input
                type="text"
                value={formulario.nome}
                onChange={(event) =>
                  setFormulario({ ...formulario, nome: event.target.value })
                }
                placeholder="Nome do cliente"
                required
              />

              <label>Telefone / WhatsApp *</label>
              <input
                type="tel"
                inputMode="numeric"
                value={formulario.telefone}
                onChange={(event) =>
                  setFormulario({
                    ...formulario,
                    telefone: formatarTelefone(event.target.value),
                  })
                }
                placeholder="(00) 00000-0000"
                maxLength={15}
                required
              />

              <label>E-mail</label>
              <input
                type="email"
                value={formulario.email}
                onChange={(event) =>
                  setFormulario({ ...formulario, email: event.target.value })
                }
                placeholder="email@exemplo.com"
              />

              <label>Endereço</label>
              <input
                type="text"
                value={formulario.endereco}
                onChange={(event) =>
                  setFormulario({ ...formulario, endereco: event.target.value })
                }
                placeholder="Endereço do cliente"
              />

              <label>Observações</label>
              <textarea
                value={formulario.observacoes}
                onChange={(event) =>
                  setFormulario({
                    ...formulario,
                    observacoes: event.target.value,
                  })
                }
                placeholder="Informações adicionais..."
              />

              <div className="modal-acoes">
                <button
                  type="button"
                  className="btn-cancelar"
                  onClick={fecharModal}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-salvar"
                  disabled={salvando}
                >
                  {salvando
                    ? "Salvando..."
                    : clienteEditando
                      ? "Salvar alterações"
                      : "Salvar cliente"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Clientes;
