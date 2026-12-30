import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../services/firebase/firebase";
import "./Login.css";

function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function fazerLogin(event) {
    event.preventDefault();

    setErro("");
    setCarregando(true);

    try {
      await signInWithEmailAndPassword(auth, email.trim(), senha);
    } catch (error) {
      console.error("Erro no login:", error);

      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/user-not-found"
      ) {
        setErro("E-mail ou senha incorretos.");
      } else if (error.code === "auth/invalid-email") {
        setErro("Informe um endereço de e-mail válido.");
      } else if (error.code === "auth/too-many-requests") {
        setErro("Muitas tentativas. Tente novamente mais tarde.");
      } else {
        setErro("Não foi possível entrar. Verifique sua conexão.");
      }
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="login-icon">
            <i className="pi pi-box"></i>
          </div>

          <h1>Gestão Papelaria</h1>
          <p>Entre na sua conta para continuar</p>
        </div>

        <form onSubmit={fazerLogin} className="login-form">
          <div className="login-field">
            <label htmlFor="email">E-mail</label>

            <input
              id="email"
              type="email"
              placeholder="Digite seu e-mail"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="senha">Senha</label>

            <input
              id="senha"
              type="password"
              placeholder="Digite sua senha"
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          {erro && (
            <div className="login-error">
              <i className="pi pi-exclamation-circle"></i>
              {erro}
            </div>
          )}

          <button type="submit" className="login-button" disabled={carregando}>
            {carregando ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <div className="login-footer">Sistema de gestão para papelarias</div>
      </div>
    </div>
  );
}

export default Login;
