import { useState } from "react";
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from "firebase/auth";

import { auth } from "../../services/firebase/firebase";
import "./Login.css";

function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const [carregando, setCarregando] = useState(false);
  const [enviandoRecuperacao, setEnviandoRecuperacao] = useState(false);

  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [modoRecuperacao, setModoRecuperacao] = useState(false);

  async function fazerLogin(event) {
    event.preventDefault();

    setErro("");
    setMensagem("");
    setCarregando(true);

    try {
      await signInWithEmailAndPassword(auth, email, senha);
    } catch (error) {
      console.error("Erro no login:", error);

      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/user-not-found"
      ) {
        setErro("E-mail ou senha incorretos.");
      } else if (error.code === "auth/too-many-requests") {
        setErro("Muitas tentativas. Tente novamente mais tarde.");
      } else {
        setErro("Não foi possível entrar. Tente novamente.");
      }
    } finally {
      setCarregando(false);
    }
  }

  async function recuperarSenha(event) {
    event.preventDefault();

    setErro("");
    setMensagem("");
    setEnviandoRecuperacao(true);

    try {
      await sendPasswordResetEmail(auth, email);

      setMensagem(
        "Se existir uma conta com esse e-mail, você receberá uma mensagem com as instruções para redefinir sua senha.",
      );
    } catch (error) {
      console.error("Erro ao recuperar senha:", error);

      if (error.code === "auth/invalid-email") {
        setErro("Informe um endereço de e-mail válido.");
      } else if (error.code === "auth/too-many-requests") {
        setErro("Muitas tentativas. Aguarde um pouco e tente novamente.");
      } else {
        setErro("Não foi possível enviar o e-mail. Tente novamente.");
      }
    } finally {
      setEnviandoRecuperacao(false);
    }
  }

  function abrirRecuperacao() {
    setErro("");
    setMensagem("");
    setModoRecuperacao(true);
  }

  function voltarLogin() {
    setErro("");
    setMensagem("");
    setModoRecuperacao(false);
  }

  return (
    <main className="login-page">
      <section className="login-layout">
        <aside className="login-brand-panel">
          <div className="brand-content">
            <div className="brand-logo">
              <svg
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-label="Símbolo Gestão Papelaria"
              >
                <path
                  d="M13 5.5H28L37 14.5V42H13V5.5Z"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M28 5.5V14.5H37"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M29.5 22.5C27.8 20.8 25.5 19.8 23 19.8C18 19.8 14.5 23.5 14.5 28.5C14.5 33.5 18 37.2 23 37.2C27.5 37.2 30.5 34.2 30.5 29.5H23"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div className="brand-name">
              <h1>Gestão Papelaria</h1>
              <span>GESTÃO INTELIGENTE</span>
            </div>

            <div className="brand-divider"></div>

            <p className="brand-description">
              Tudo o que sua papelaria precisa, organizado em um só lugar.
            </p>
          </div>

          <div className="brand-bottom">
            <span>ORGANIZAÇÃO · CONTROLE · RESULTADOS</span>
          </div>
        </aside>

        <section className="login-form-panel">
          <div className="login-form-container">
            <div className="login-heading">
              <span className="login-eyebrow">
                {modoRecuperacao
                  ? "RECUPERAÇÃO DE ACESSO"
                  : "ACESSO AO SISTEMA"}
              </span>

              <h2>
                {modoRecuperacao ? "Recuperar senha." : "Bem-vindo de volta."}
              </h2>

              <p>
                {modoRecuperacao
                  ? "Informe seu e-mail cadastrado para receber o link de recuperação."
                  : "Informe seus dados para acessar sua conta."}
              </p>
            </div>

            {modoRecuperacao ? (
              <form onSubmit={recuperarSenha}>
                <div className="login-field">
                  <label htmlFor="email">E-mail cadastrado</label>

                  <input
                    id="email"
                    type="email"
                    placeholder="seuemail@exemplo.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>

                {erro && (
                  <div className="login-error" role="alert">
                    {erro}
                  </div>
                )}

                {mensagem && (
                  <div className="login-success" role="status">
                    {mensagem}
                  </div>
                )}

                <button
                  type="submit"
                  className="login-button"
                  disabled={enviandoRecuperacao}
                >
                  {enviandoRecuperacao
                    ? "Enviando..."
                    : "Enviar link de recuperação"}

                  {!enviandoRecuperacao && <span aria-hidden="true">→</span>}
                </button>

                <button
                  type="button"
                  className="back-login-button"
                  onClick={voltarLogin}
                >
                  ← Voltar para o login
                </button>
              </form>
            ) : (
              <form onSubmit={fazerLogin}>
                <div className="login-field">
                  <label htmlFor="email">E-mail</label>

                  <input
                    id="email"
                    type="email"
                    placeholder="seuemail@exemplo.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>

                <div className="login-field">
                  <label htmlFor="senha">Senha</label>

                  <div className="password-wrapper">
                    <input
                      id="senha"
                      type={mostrarSenha ? "text" : "password"}
                      placeholder="Digite sua senha"
                      value={senha}
                      onChange={(event) => setSenha(event.target.value)}
                      autoComplete="current-password"
                      required
                    />

                    <button
                      type="button"
                      className="show-password"
                      onClick={() => setMostrarSenha(!mostrarSenha)}
                    >
                      {mostrarSenha ? "Ocultar" : "Mostrar"}
                    </button>
                  </div>
                </div>

                <div className="forgot-password">
                  <button type="button" onClick={abrirRecuperacao}>
                    Esqueceu sua senha?
                  </button>
                </div>

                {erro && (
                  <div className="login-error" role="alert">
                    {erro}
                  </div>
                )}

                <button
                  type="submit"
                  className="login-button"
                  disabled={carregando}
                >
                  {carregando ? "Entrando..." : "Entrar"}
                  {!carregando && <span aria-hidden="true">→</span>}
                </button>
              </form>
            )}

            <div className="login-security">
              <span className="security-indicator"></span>
              Acesso protegido e seguro
            </div>
          </div>

          <footer className="login-footer">
            © {new Date().getFullYear()} Gestão Papelaria. Todos os direitos
            reservados.
          </footer>
        </section>
      </section>
    </main>
  );
}

export default Login;
