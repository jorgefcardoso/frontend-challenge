import { useState, type FormEvent } from "react";
import { Facebook, Instagram, Linkedin, LogIn, Twitter, X, Youtube } from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { useDialogAccessibility } from "@/features/marketplace/hooks/useDialogAccessibility";

export function LoginDialog({ onClose }: { onClose: () => void }) {
  const { login, register } = useAuth();
  const dialogRef = useDialogAccessibility<HTMLElement>(onClose);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(name, email, password);
      onClose();
    } catch (cause) {
      const message = cause as { response?: { data?: { message?: string } } };
      setError(message.response?.data?.message ?? "Não foi possível concluir. Tente novamente.");
    } finally { setBusy(false); }
  };
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialogRef} className="login-dialog" role="dialog" aria-modal="true" aria-labelledby="login-title" tabIndex={-1}>
      <button className="close-button dialog-close" onClick={onClose} aria-label="Fechar janela"><X /></button>
      <p className="eyebrow">{mode === "login" ? "BEM-VINDO DE VOLTA" : "JUNTE-SE À KURIO"}</p>
      <h2 id="login-title">{mode === "login" ? "Entre na sua conta" : "Crie sua conta"}</h2>
      <p className="login-subtitle">Acesse sua coleção e continue explorando a Kurio.</p>
      <form onSubmit={submit}>
        {mode === "register" && <label>Nome<input autoComplete="name" value={name} onChange={event => setName(event.target.value)} required minLength={2} placeholder="Seu nome" /></label>}
        <label>E-mail<input autoComplete="email" type="email" value={email} onChange={event => setEmail(event.target.value)} required placeholder="voce@email.com" /></label>
        <label>Senha<input autoComplete={mode === "login" ? "current-password" : "new-password"} type="password" value={password} onChange={event => setPassword(event.target.value)} required minLength={mode === "register" ? 8 : 1} placeholder={mode === "register" ? "Mínimo de 8 caracteres" : "Sua senha"} /></label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="button login-submit" type="submit" disabled={busy}>{busy ? "Aguarde..." : mode === "login" ? "Entrar" : "Criar conta"} <LogIn size={15}/></button>
      </form>
      <p className="login-register">{mode === "login" ? "Ainda não tem conta?" : "Já possui uma conta?"} <button type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}> {mode === "login" ? "Criar conta" : "Entrar"}</button></p>
      {mode === "login" && <p className="auth-demo-hint">Acesso demonstrativo: demo@kurio.com / Kurio123!</p>}
    </section>
  </div>;
}

export function Footer({ onOpenLogin }: { onOpenLogin: () => void }) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  return <footer className="site-footer">
    <div className="footer-top">
      <div className="footer-feature"><span className="footer-medallion">W</span><h3>Segurança da carteira</h3><p>Proteja sua carteira e colecione arte digital verificada com confiança.</p></div>
      <div className="footer-feature"><span className="footer-medallion">C</span><h3>Criadores em destaque</h3><p>Conheça artistas, estúdios e comunidades que moldam a cultura digital na rede.</p></div>
      <div className="footer-feature"><span className="footer-medallion">D</span><h3>Alertas de lançamentos</h3><p>Receba calendários de cunhagem, novidades de listas de acesso e análises do mercado.</p></div>
      <form className="newsletter" onSubmit={event => { event.preventDefault(); setSubmitted(true); }}>
        <h3>Antecipe-se ao próximo lançamento</h3><div className="newsletter-form-row"><input type="email" required value={email} onChange={event => { setEmail(event.target.value); setSubmitted(false); }} placeholder="digite seu e-mail..." aria-label="E-mail para receber novidades"/><button className="button" type="submit">Enviar</button></div>
        <p>{submitted ? "Inscrição recebida! Em breve você receberá novidades da Kurio." : "Receba lançamentos selecionados, histórias de criadores e novidades do mercado."}</p>
      </form>
    </div>
    <div className="footer-brand-band"><a className="wordmark" href="#top"><img src="/favicon.svg" alt="Kurio" /></a><p>Feito para colecionadores,<br/>criadores e cultura</p><a href="mailto:contato@email.com">contato@email.com</a><a href="tel:+551140028922">+55 11 4002 8922</a></div>
    <div className="footer-bottom">
      <div><h4>Meu perfil</h4><a href="#login" onClick={event => { event.preventDefault(); onOpenLogin(); }}>Meu perfil</a><a href="#login" onClick={event => { event.preventDefault(); onOpenLogin(); }}>Minha coleção</a><a href="#login" onClick={event => { event.preventDefault(); onOpenLogin(); }}>Atividade</a><a href="#login" onClick={event => { event.preventDefault(); onOpenLogin(); }}>Estúdio do criador</a><a href="#login" onClick={event => { event.preventDefault(); onOpenLogin(); }}>Lista de interesse</a></div>
      <div><h4>Central de ajuda</h4><a href="#journal">Central de ajuda</a><a href="#journal">Como comprar NFTs</a><a href="#journal">Carteira e segurança</a><a href="#journal">Política do mercado</a><a href="#journal">Denunciar item</a></div>
      <div><h4>Coleções</h4><a href="#market">Arte digital</a><a href="#market">Fotografia</a><a href="#market">Música</a><a href="#market">Arte 3D</a><a href="#market">Utilidade</a></div>
      <div className="footer-social"><h4>Redes sociais</h4><div className="social-links"><a href="#top" aria-label="Facebook"><Facebook/></a><a href="#top" aria-label="Instagram"><Instagram/></a><a href="#top" aria-label="Twitter"><Twitter/></a><a href="#top" aria-label="LinkedIn"><Linkedin/></a><a href="#top" aria-label="YouTube"><Youtube/></a></div><h4 className="wallet-heading">Carteiras compatíveis</h4><div className="wallet-chips"><span>METAMASK</span><span>WALLETCONNECT</span><span>COINBASE</span></div></div>
    </div>
    <p className="copyright">© 2026 Kurio. Propriedade digital para todos.</p>
  </footer>;
}

