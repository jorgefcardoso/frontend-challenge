import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/features/auth/auth-context";
import { useUpdatePassword, useUpdateProfile, useWallets } from "@/features/account/hooks/useAccountData";
import type { Wallet } from "@/features/account/types";

const fileToDataUrl = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Arquivo inválido."));
  reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
  reader.readAsDataURL(file);
});

export function ProfilePage() {
  const { user, loading, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const wallets = useWallets();
  const profileMutation = useUpdateProfile();
  const passwordMutation = useUpdatePassword();
  const [name, setName] = useState(user?.name ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? "");
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [label, setLabel] = useState("");
  const [address, setAddress] = useState("");
  const [network, setNetwork] = useState<Wallet["network"]>("Ethereum");
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editNetwork, setEditNetwork] = useState<Wallet["network"]>("Ethereum");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { if (!loading && !user) void navigate({ to: "/" }); }, [loading, user, navigate]);
  useEffect(() => { if (user) { setName(user.name); setAvatarUrl(user.avatarUrl ?? ""); } }, [user]);
  if (loading || !user) return <main id="main-content" tabIndex={-1} className="kurio-page"><div className="page-shell auth-profile-loading">Verificando sessão...</div></main>;

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault(); setError(""); setNotice("");
    try { const updated = await profileMutation.mutateAsync({ name, avatarUrl }); updateUser({ ...user, ...updated }); setNotice("Perfil atualizado com sucesso."); }
    catch { setError("Não foi possível atualizar o perfil."); }
  };
  const selectAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(""); setNotice("");
    if (!/image\/(png|jpeg|webp|gif)/.test(file.type) || file.size > 1_000_000) { setError("Escolha uma imagem PNG, JPG, WebP ou GIF de até 1 MB."); event.target.value = ""; return; }
    setAvatarLoading(true);
    try { setAvatarUrl(await fileToDataUrl(file)); }
    catch { setError("Não foi possível carregar a imagem selecionada."); event.target.value = ""; }
    finally { setAvatarLoading(false); }
  };
  const changePassword = async (event: FormEvent) => {
    event.preventDefault(); setError(""); setNotice("");
    if (newPassword !== confirmPassword) { setError("A confirmação da nova senha não corresponde."); return; }
    try { await passwordMutation.mutateAsync({ currentPassword, newPassword }); setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); setNotice("Senha alterada. Use a nova senha no próximo login."); }
    catch (cause) { const message = cause as { response?: { data?: { message?: string } } }; setError(message.response?.data?.message ?? "Não foi possível alterar a senha."); }
  };
  const addWallet = async (event: FormEvent) => {
    event.preventDefault(); setError(""); setNotice("");
    try { await wallets.add({ label, address, network }); setLabel(""); setAddress(""); setNotice("Carteira adicionada."); }
    catch (cause) { const message = cause as { response?: { data?: { message?: string } } }; setError(message.response?.data?.message ?? "Não foi possível cadastrar a carteira."); }
  };
  const beginWalletEdit = (wallet: Wallet) => { setEditingWallet(wallet); setEditLabel(wallet.label); setEditAddress(wallet.address); setEditNetwork(wallet.network); setError(""); };
  const saveWalletEdit = async (event: FormEvent) => {
    event.preventDefault(); if (!editingWallet) return;
    setError(""); setNotice("");
    try { await wallets.edit(editingWallet.id, { label: editLabel, address: editAddress, network: editNetwork }); setEditingWallet(null); setNotice("Carteira atualizada."); }
    catch (cause) { const message = cause as { response?: { data?: { message?: string } } }; setError(message.response?.data?.message ?? "Não foi possível editar a carteira."); }
  };

  return <main id="main-content" tabIndex={-1} className="kurio-page account-page"><div className="page-shell">
    <header className="site-header"><Link className="wordmark" to="/"><img src="/favicon.svg" alt="Kurio" /></Link><nav className="main-nav"><Link to="/">Início</Link><Link to="/favoritos">Favoritos</Link><Link to="/carrinho">Carrinho</Link></nav><button className="button button-small" onClick={() => void logout().then(() => navigate({ to: "/" }))}>Sair</button></header>
    <section className="profile-panel account-panel"><p className="eyebrow">MINHA CONTA</p><div className="profile-heading"><div className="profile-avatar">{avatarUrl ? <img src={avatarUrl} alt={`Foto de perfil de ${user.name}`} /> : <span>{user.name.slice(0, 1).toUpperCase()}</span>}</div><div><h1>Olá, {user.name}</h1><p>Gerencie suas informações, sua coleção e suas carteiras.</p></div></div>
      <form className="account-form" onSubmit={saveProfile}><h2>Dados do perfil</h2><label>Nome de exibição<input aria-label="Nome de exibição" value={name} onChange={event => setName(event.target.value)} minLength={2} maxLength={60} required /></label><label>E-mail<input value={user.email} readOnly /></label><label>Foto de perfil<input aria-label="Foto de perfil" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={selectAvatar} /></label><div className="profile-form-actions"><button className="button" type="submit" disabled={profileMutation.isPending || avatarLoading}>{avatarLoading ? "Carregando foto..." : profileMutation.isPending ? "Salvando..." : "Salvar alterações"}</button>{avatarUrl && <button className="outline-button" type="button" onClick={() => setAvatarUrl("")}>Remover foto</button>}</div></form>
      <form className="account-form" onSubmit={changePassword}><h2>Alterar senha</h2><label>Senha atual<input aria-label="Senha atual" type="password" autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} required /></label><label>Nova senha<input aria-label="Nova senha" type="password" autoComplete="new-password" minLength={8} maxLength={128} value={newPassword} onChange={event => setNewPassword(event.target.value)} required /></label><label>Confirmar nova senha<input aria-label="Confirmar nova senha" type="password" autoComplete="new-password" minLength={8} maxLength={128} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required /></label><button className="button" type="submit" disabled={passwordMutation.isPending}>{passwordMutation.isPending ? "Atualizando..." : "Alterar senha"}</button></form>
      <section className="wallet-manager"><div className="account-section-heading"><div><h2>Minhas carteiras</h2><p>Cadastre endereços demonstrativos para organizar seus ativos.</p></div><span>{wallets.wallets.length} carteira(s)</span></div>
        {wallets.loading ? <p role="status">Carregando carteiras...</p> : <div className="wallet-list">{wallets.wallets.map(wallet => <article className="wallet-row" key={wallet.id}><div><strong>{wallet.label}</strong><span>{wallet.address}</span><small>{wallet.network}{wallet.isDefault ? " · Principal" : ""}</small></div><div className="wallet-row-actions"><button type="button" className="outline-button" onClick={() => beginWalletEdit(wallet)}>Editar</button>{!wallet.isDefault && <button type="button" className="outline-button" onClick={() => void wallets.setDefault(wallet.id)}>Definir principal</button>}<button type="button" className="wallet-remove" aria-label={`Remover ${wallet.label}`} onClick={() => { if (window.confirm(`Remover ${wallet.label}?`)) void wallets.remove(wallet.id); }}>Remover</button></div></article>)}</div>}
        {editingWallet && <form className="wallet-add-form" onSubmit={saveWalletEdit}><h3>Editar carteira</h3><div className="wallet-add-grid"><label>Nome<input aria-label="Nome da carteira editada" value={editLabel} onChange={event => setEditLabel(event.target.value)} required minLength={2} /></label><label>Rede<select aria-label="Rede da carteira editada" value={editNetwork} onChange={event => setEditNetwork(event.target.value as Wallet["network"])}><option>Ethereum</option><option>Polygon</option><option>Solana</option></select></label><label className="wallet-address-field">Endereço<input aria-label="Endereço da carteira editada" value={editAddress} onChange={event => setEditAddress(event.target.value)} required minLength={8} /></label></div><div className="profile-form-actions"><button className="button" type="submit" disabled={wallets.busy}>Salvar carteira</button><button className="outline-button" type="button" onClick={() => setEditingWallet(null)}>Cancelar</button></div></form>}
        <form className="wallet-add-form" onSubmit={addWallet}><h3>Adicionar carteira</h3><div className="wallet-add-grid"><label>Nome<input value={label} onChange={event => setLabel(event.target.value)} required minLength={2} placeholder="Minha carteira" /></label><label>Rede<select value={network} onChange={event => setNetwork(event.target.value as Wallet["network"])}><option>Ethereum</option><option>Polygon</option><option>Solana</option></select></label><label className="wallet-address-field">Endereço<input value={address} onChange={event => setAddress(event.target.value)} required minLength={8} placeholder="Endereço público da carteira" /></label></div><button className="button" type="submit" disabled={wallets.busy}>{wallets.busy ? "Salvando..." : "Adicionar carteira"}</button></form>
      </section>
      {(notice || error || wallets.error) && <p className={error || wallets.error ? "auth-error" : "account-success"} role={error || wallets.error ? "alert" : "status"}>{error || (wallets.error ? "Não foi possível concluir a operação de carteira." : notice)}</p>}
      <div className="account-shortcuts"><Link className="button" to="/favoritos">Ver meus favoritos</Link><Link className="outline-button" to="/">Voltar ao mercado</Link></div>
    </section>
  </div></main>;
}
