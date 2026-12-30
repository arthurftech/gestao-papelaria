import { useState } from "react";
import "./Clientes.css";

function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [clientesExcluidos, setClientesExcluidos] = useState([]);
  const [busca, setBusca] = useState("");
  const [modalAberto, setModalAberto] = useState(false);
  const [clienteEditando, setClienteEditando] = useState(null);

  const formularioInicial = {
    nome: "",
    telefone: "",
    email: "",
    endereco: "",
    observacoes: "",
  };

  const [formulario, setFormulario] = useState(formularioInicial);

  // Formatar telefone automaticamente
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

  // Abrir cadastro
  function abrirCadastro() {
    setClienteEditando(null);
    setFormulario({ ...formularioInicial });
    setModalAberto(true);
  }

  // Editar cliente
  function editarCliente(cliente) {
    setClienteEditando(cliente);

    setFormulario({
      nome: cliente.nome,
      telefone: cliente.telefone,
      email: cliente.email,
      endereco: cliente.endereco,
      observacoes: cliente.observacoes,
    });

    setModalAberto(true);
  }

  // Salvar cliente
  function salvarCliente(event) {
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
      telefone: formatarTelefone(telefoneNumeros),
    };

    if (clienteEditando) {
      setClientes((lista) =>
        lista.map((cliente) =>
          cliente.id === clienteEditando.id
            ? { ...cliente, ...dadosCliente }
            : cliente,
        ),
      );
    } else {
      const novoCliente = {
        id: Date.now(),
        ...dadosCliente,
        ativo: true,
        dataCadastro: new Date().toISOString(),
      };

      setClientes((lista) => [...lista, novoCliente]);
    }

    fecharModal();
  }

  // Fechar modal
  function fecharModal() {
    setModalAberto(false);
    setClienteEditando(null);
    setFormulario({ ...formularioInicial });
  }

  // Inativar cliente
  function inativarCliente(id) {
    const confirmar = window.confirm("Deseja realmente inativar este cliente?");

    if (!confirmar) return;

    setClientes((lista) =>
      lista.map((cliente) =>
        cliente.id === id ? { ...cliente, ativo: false } : cliente,
      ),
    );
  }

  // Ativar cliente
  function ativarCliente(id) {
    const confirmar = window.confirm("Deseja reativar este cliente?");

    if (!confirmar) return;

    setClientes((lista) =>
      lista.map((cliente) =>
        cliente.id === id ? { ...cliente, ativo: true } : cliente,
      ),
    );
  }

  // Excluir cliente, enviando para a área de excluídos
  function excluirCliente(id) {
    const confirmar = window.confirm(
      "Deseja excluir este cliente? Você poderá restaurá-lo depois.",
    );

    if (!confirmar) return;

    const clienteExcluido = clientes.find((cliente) => cliente.id === id);

    if (!clienteExcluido) return;

    setClientes((lista) => lista.filter((cliente) => cliente.id !== id));

    setClientesExcluidos((lista) => [
      ...lista,
      {
        ...clienteExcluido,
        dataExclusao: new Date().toISOString(),
      },
    ]);
  }

  // Restaurar cliente excluído
  function restaurarCliente(id) {
    const confirmar = window.confirm("Deseja restaurar este cliente?");

    if (!confirmar) return;

    const clienteRestaurado = clientesExcluidos.find(
      (cliente) => cliente.id === id,
    );

    if (!clienteRestaurado) return;

    // Copiar os dados e remover a data de exclusão
    const dadosCliente = { ...clienteRestaurado };
    delete dadosCliente.dataExclusao;

    // Devolver o cliente para a lista principal
    setClientes((lista) => [...lista, dadosCliente]);

    // Remover da lista de excluídos
    setClientesExcluidos((lista) =>
      lista.filter((cliente) => cliente.id !== id),
    );

    alert("Cliente restaurado com sucesso!");
  }

  // Filtrar clientes ativos e inativos
  const clientesFiltrados = clientes.filter((cliente) =>
    `${cliente.nome} ${cliente.telefone}`
      .toLowerCase()
      .includes(busca.toLowerCase()),
  );

  // Filtrar clientes excluídos
  const excluidosFiltrados = clientesExcluidos.filter((cliente) =>
    `${cliente.nome} ${cliente.telefone}`
      .toLowerCase()
      .includes(busca.toLowerCase()),
  );

  return (
    <div className="clientes-page">
      {/* Cabeçalho */}
      <div className="clientes-header">
        <div>
          <h2>Clientes</h2>
          <p>Gerencie os clientes da sua papelaria.</p>
        </div>

        <button
          type="button"
          className="btn-novo-cliente"
          onClick={abrirCadastro}
        >
          <i className="pi pi-plus"></i>
          Novo cliente
        </button>
      </div>

      {/* Busca */}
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

      {/* Lista principal */}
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
            {clientesFiltrados.map((cliente) => (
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
                    {/* Editar */}
                    <button
                      type="button"
                      title="Editar cliente"
                      onClick={() => editarCliente(cliente)}
                    >
                      <i className="pi pi-pencil"></i>
                    </button>

                    {/* Inativar */}
                    {cliente.ativo && (
                      <button
                        type="button"
                        title="Inativar cliente"
                        onClick={() => inativarCliente(cliente.id)}
                      >
                        <i className="pi pi-ban"></i>
                      </button>
                    )}

                    {/* Ativar */}
                    {!cliente.ativo && (
                      <button
                        type="button"
                        title="Ativar cliente"
                        onClick={() => ativarCliente(cliente.id)}
                      >
                        <i className="pi pi-check-circle"></i>
                      </button>
                    )}

                    {/* Excluir */}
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
            ))}

            {clientesFiltrados.length === 0 && (
              <tr>
                <td colSpan="5" className="sem-clientes">
                  Nenhum cliente cadastrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Área de clientes excluídos */}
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
                  {new Date(cliente.dataExclusao).toLocaleDateString("pt-BR")}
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

      {/* Modal de cadastro e edição */}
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
                  setFormulario({
                    ...formulario,
                    nome: event.target.value,
                  })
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
                  setFormulario({
                    ...formulario,
                    email: event.target.value,
                  })
                }
                placeholder="email@exemplo.com"
              />

              <label>Endereço</label>
              <input
                type="text"
                value={formulario.endereco}
                onChange={(event) =>
                  setFormulario({
                    ...formulario,
                    endereco: event.target.value,
                  })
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

                <button type="submit" className="btn-salvar">
                  {clienteEditando ? "Salvar alterações" : "Salvar cliente"}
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
