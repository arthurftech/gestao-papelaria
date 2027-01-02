import { useEffect, useState } from "react";
import { NavLink, Routes, Route, useLocation } from "react-router-dom";

import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, getDocs } from "firebase/firestore";

import { auth, db } from "./services/firebase/firebase";

import Clientes from "./pages/Clientes/Clientes";
import Produtos from "./pages/Produtos/Produtos";
import Login from "./pages/Login/Login";
import Producoes from "./pages/Producoes/Producoes";

import "./App.css";

const menuItems = [
  { icon: "pi pi-home", label: "Dashboard", path: "/" },
  { icon: "pi pi-users", label: "Clientes", path: "/clientes" },
  { icon: "pi pi-box", label: "Produtos", path: "/produtos" },
  { icon: "pi pi-list", label: "Produções", path: "/producoes" },
  { icon: "pi pi-shopping-cart", label: "Pedidos", path: "/pedidos" },
  { icon: "pi pi-warehouse", label: "Estoque", path: "/estoque" },
  { icon: "pi pi-calculator", label: "Precificação", path: "/precificacao" },
  { icon: "pi pi-wallet", label: "Financeiro", path: "/financeiro" },
  { icon: "pi pi-chart-bar", label: "Relatórios", path: "/relatorios" },
];

function Dashboard() {
  const [dados, setDados] = useState({
    clientes: 0,
    produtos: 0,
    producoesAguardando: 0,
    producoesEmAndamento: 0,
    producoesConcluidas: 0,
    producoesRecentes: [],
  });

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarDashboard() {
      try {
        setCarregando(true);
        setErro("");

        const usuario = auth.currentUser;

        if (!usuario) {
          throw new Error("Usuário não autenticado.");
        }

        const caminho = ["papelarias", usuario.uid];

        const [clientesSnapshot, produtosSnapshot, producoesSnapshot] =
          await Promise.all([
            getDocs(collection(db, ...caminho, "clientes")),
            getDocs(collection(db, ...caminho, "produtos")),
            getDocs(collection(db, ...caminho, "producoes")),
          ]);

        const clientes = clientesSnapshot.docs
          .map((documento) => ({
            id: documento.id,
            ...documento.data(),
          }))
          .filter((cliente) => cliente.excluido !== true);

        const produtos = produtosSnapshot.docs
          .map((documento) => ({
            id: documento.id,
            ...documento.data(),
          }))
          .filter((produto) => produto.excluido !== true);

        const producoes = producoesSnapshot.docs
          .map((documento) => ({
            id: documento.id,
            ...documento.data(),
          }))
          .filter((producao) => producao.excluido !== true);

        setDados({
          clientes: clientes.length,
          produtos: produtos.length,

          producoesAguardando: producoes.filter(
            (producao) => producao.status === "aguardando",
          ).length,

          producoesEmAndamento: producoes.filter(
            (producao) => producao.status === "em_producao",
          ).length,

          producoesConcluidas: producoes.filter(
            (producao) => producao.status === "concluida",
          ).length,

          producoesRecentes: [...producoes]
            .sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""))
            .slice(0, 5),
        });
      } catch (error) {
        console.error("Erro ao carregar Dashboard:", error);
        setErro("Não foi possível carregar as informações do Dashboard.");
      } finally {
        setCarregando(false);
      }
    }

    carregarDashboard();
  }, []);

  function formatarData(data) {
    if (!data) return "-";

    const partes = data.split("-");

    if (partes.length !== 3) return data;

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }

  function obterTextoStatus(status) {
    const textos = {
      aguardando: "Aguardando",
      em_producao: "Em produção",
      concluida: "Concluída",
      cancelada: "Cancelada",
    };

    return textos[status] || status;
  }

  if (carregando) {
    return (
      <div className="panel">
        <p>Carregando informações do Dashboard...</p>
      </div>
    );
  }

  return (
    <>
      {erro && <div className="producao-mensagem erro">{erro}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <span>Clientes cadastrados</span>
          <h2>{dados.clientes}</h2>
          <small>Total de clientes</small>
        </div>

        <div className="stat-card">
          <span>Produtos cadastrados</span>
          <h2>{dados.produtos}</h2>
          <small>Total de produtos</small>
        </div>

        <div className="stat-card">
          <span>Produções aguardando</span>
          <h2>{dados.producoesAguardando}</h2>
          <small>Aguardando início</small>
        </div>

        <div className="stat-card">
          <span>Produções em andamento</span>
          <h2>{dados.producoesEmAndamento}</h2>
          <small>Em produção</small>
        </div>

        <div className="stat-card">
          <span>Produções concluídas</span>
          <h2>{dados.producoesConcluidas}</h2>
          <small>Total concluído</small>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="panel">
          <div className="dashboard-panel-cabecalho">
            <div>
              <h3>Produções recentes</h3>
              <p>Acompanhe as últimas produções cadastradas.</p>
            </div>

            <i className="pi pi-list dashboard-panel-icone"></i>
          </div>

          {dados.producoesRecentes.length === 0 ? (
            <div className="dashboard-sem-producao">
              <i className="pi pi-inbox"></i>
              <p>Nenhuma produção cadastrada.</p>
            </div>
          ) : (
            <div className="dashboard-atividades">
              {dados.producoesRecentes.map((producao) => (
                <div key={producao.id} className="dashboard-atividade">
                  <div className="dashboard-atividade-info">
                    <div className="dashboard-atividade-titulo">
                      <strong>{producao.clienteNome || "Cliente"}</strong>

                      <span className="dashboard-atividade-quantidade">
                        {producao.quantidade || 1} un.
                      </span>
                    </div>

                    <p>{producao.produtoNome || "Produto"}</p>

                    <div className="dashboard-atividade-data">
                      <i className="pi pi-calendar"></i>

                      <span>
                        Previsão de conclusão:{" "}
                        {formatarData(producao.previsaoConclusao)}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`dashboard-status status-${producao.status}`}
                  >
                    {obterTextoStatus(producao.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <h3>Acesso rápido</h3>

          <p>Selecione uma opção no menu para acessar os módulos do sistema.</p>

          <div className="dashboard-resumo">
            <p>
              <strong>{dados.clientes}</strong> clientes cadastrados
            </p>

            <p>
              <strong>{dados.produtos}</strong> produtos cadastrados
            </p>

            <p>
              <strong>
                {dados.producoesAguardando + dados.producoesEmAndamento}
              </strong>{" "}
              produções pendentes de conclusão
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

function PlaceholderPage({ title }) {
  return (
    <div className="panel">
      <h3>{title}</h3>

      <p style={{ marginTop: "15px", color: "#858c9b" }}>
        Estamos preparando esta funcionalidade.
      </p>
    </div>
  );
}

function App() {
  const [usuario, setUsuario] = useState(null);
  const [verificandoLogin, setVerificandoLogin] = useState(true);

  const location = useLocation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (usuarioAtual) => {
      setUsuario(usuarioAtual);
      setVerificandoLogin(false);
    });

    return () => unsubscribe();
  }, []);

  async function sairDoSistema() {
    try {
      await signOut(auth);
    } catch (erro) {
      console.error("Erro ao sair:", erro);
      alert("Não foi possível sair da conta.");
    }
  }

  if (verificandoLogin) {
    return <div className="app-loading">Verificando acesso...</div>;
  }

  if (!usuario) {
    return <Login />;
  }

  const currentPage = menuItems.find((item) => item.path === location.pathname);

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>Gestão Papelaria</h2>
          <span>Sistema de gestão</span>
        </div>

        <nav className="sidebar-menu">
          {menuItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `menu-item ${isActive ? "active" : ""}`
              }
            >
              <i className={item.icon}></i>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <h2>{currentPage?.label || "Página não encontrada"}</h2>

          <div className="topbar-user">
            <span>{usuario.email}</span>

            <button
              type="button"
              className="logout-button"
              onClick={sairDoSistema}
              title="Sair da conta"
            >
              <i className="pi pi-sign-out"></i>
              <span>Sair</span>
            </button>
          </div>
        </header>

        <section className="dashboard-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/clientes" element={<Clientes />} />
            <Route path="/produtos" element={<Produtos />} />
            <Route path="/producoes" element={<Producoes />} />

            {menuItems
              .filter(
                (item) =>
                  item.path !== "/" &&
                  item.path !== "/clientes" &&
                  item.path !== "/produtos" &&
                  item.path !== "/producoes",
              )
              .map((item) => (
                <Route
                  key={item.path}
                  path={item.path}
                  element={<PlaceholderPage title={item.label} />}
                />
              ))}
          </Routes>
        </section>
      </main>
    </div>
  );
}

export default App;
