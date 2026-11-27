import { useState, type ComponentType } from "react";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/features/auth/auth-context";
import { LoginDialog } from "@/features/marketplace/components/SharedChrome";

export function withAuth(Component: ComponentType) {
  return function AuthenticatedRoute() {
    const { user, loading } = useAuth();
    const [loginOpen, setLoginOpen] = useState(true);

    if (loading) {
      return <main className="kurio-page"><div className="page-shell auth-profile-loading" role="status">Verificando sessão...</div></main>;
    }

    if (!user) {
      return <main id="main-content" tabIndex={-1} className="kurio-page"><div className="page-shell auth-profile-loading">
        <h1>Área exclusiva para colecionadores</h1>
        <p>Esta área está disponível apenas para colecionadores autenticados.</p>
        <div className="account-shortcuts">
          {!loginOpen && <button className="button" type="button" onClick={() => setLoginOpen(true)}>Entrar ou criar conta</button>}
          <Link className="outline-button" to="/">Voltar ao mercado</Link>
        </div>
        {loginOpen && <LoginDialog onClose={() => setLoginOpen(false)} />}
      </div></main>;
    }

    return <Component />;
  };
}
