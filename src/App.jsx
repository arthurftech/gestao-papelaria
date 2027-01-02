import { useEffect, useState } from "react";
import { NavLink, Routes, Route, useLocation } from "react-router-dom";

import { onAuthStateChanged, signOut } from "firebase/auth";

import { auth } from "./services/firebase/firebase";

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
  return (
    <>
      <div className="stats-grid">
        <div className="stat-card">
          <span>Clientes cadastrados</span>
          <h2>0</h2>
          <small>Total de clientes</small>
        </div>

        <div className="stat-card">
          <span>Pedidos em andamento</span>
          <h2>0</h2>
          <small>Pedidos ativos</small>
        </div>

        <div className="stat-card">
          <span>Produções concluídas</span>
          <h2>0</h2>
          <small>Total de produções</small>
        </div>

        <div className="stat-card">
          <span>Receita do mês</span>
          <h2>R$ 0,00</h2>
          <small>Recebimentos registrados</small>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="panel">
          <h3>Atividades recentes</h3>
          <p>Nenhuma atividade registrada.</p>
        </div>

        <div className="panel">
          <h3>Acesso rápido</h3>
          <p>Selecione uma opção no menu para começar.</p>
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
                  item.path !== "/produtos",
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
