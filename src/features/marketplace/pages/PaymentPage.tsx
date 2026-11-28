
import { useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, LogIn, Search, ShoppingCart, X, AlertCircle, LoaderCircle, ReceiptText } from "lucide-react";
import Decimal from "decimal.js";
import { useCart } from "@/features/marketplace/hooks/useCart";
import { Footer, LoginDialog } from "@/features/marketplace/components/SharedChrome";
import { nfts } from "@/features/marketplace/data/nfts";
import { createOrder } from "@/features/marketplace/api/orders";
import { useAuth } from "@/features/auth/auth-context";
import type { CartEntry } from "@/features/marketplace/types/contracts";
import type { CreateOrderInput, OrderStatus } from "@/features/marketplace/types/orders";
import { useDialogAccessibility } from "@/features/marketplace/hooks/useDialogAccessibility";
import { useRealtime } from "@/services/realtime/realtime-context";
import { marketplaceKeys } from "@/features/marketplace/hooks/useMarketplaceQueries";

const money = (value: Decimal.Value, digits = 2) => new Decimal(value).toFixed(digits);

function PaymentHeader({ count, onLogin }: { count: number; onLogin: () => void }) {
  return <header className="site-header payment-header">
    <Link className="wordmark" to="/"><img src="/favicon.svg" alt="Kurio" /></Link>
    <nav className="main-nav" aria-label="Navegação principal">
      <Link to="/">Início</Link><Link className="active" to="/" hash="market">Mercado</Link><Link to="/" hash="collections">Criadores</Link><Link to="/" hash="journal">Aprenda</Link>
    </nav>
    <div className="header-actions">
      <Link className="icon-button" to="/" hash="market" aria-label="Buscar"><Search size={19}/></Link>
      <Link className="cart-link" to="/carrinho" aria-label={`Carrinho com ${count} unidades`}><ShoppingCart size={21}/><span className="cart-count">{count}</span></Link>
      <button className="button button-small login-button" onClick={onLogin}><LogIn size={15}/> Entrar</button>
    </div>
  </header>;
}

export function PaymentPage() {
  const cartState = useCart();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { revision: realtimeRevision } = useRealtime();
  const idempotencyKey = useRef<string | null>(null);
  const navigate = useNavigate();
  const items = cartState.items;
  const [loginOpen, setLoginOpen] = useState(false);
  const [wallet, setWallet] = useState("Coinbase Wallet");
  const [useAnotherWallet, setUseAnotherWallet] = useState(false);
  const [coupon, setCoupon] = useState(window.localStorage.getItem("kurio-coupon-code") ?? "");
  const [couponRate, setCouponRate] = useState(Number(window.localStorage.getItem("kurio-coupon-rate") ?? "0"));
  const [couponMessage, setCouponMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedOrder, setSubmittedOrder] = useState<{id:string;paymentStatus:OrderStatus}|null>(null);
  const successDialogRef = useDialogAccessibility<HTMLElement>(() => setSubmittedOrder(null), submittedOrder !== null);

  const rows = useMemo(() => {
    // A revisão força a leitura dos dados mutáveis do catálogo após nft.updated.
    void realtimeRevision;
    return items.map(entry => ({ ...entry, nft: queryClient.getQueryData<(typeof nfts)[number]>(marketplaceKeys.nft(entry.slug)) ?? nfts.find(nft => nft.slug === entry.slug) })).filter((entry): entry is CartEntry & { nft: (typeof nfts)[number] } => Boolean(entry.nft));
  }, [items, realtimeRevision, queryClient]);
  const subtotal = useMemo(() => rows.reduce((sum, row) => sum.plus(new Decimal(row.nft.price).mul(row.quantity)), new Decimal(0)), [rows]);
  const discount = subtotal.mul(couponRate).div(100);
  const networkFee = rows.length ? new Decimal("0.016") : new Decimal(0);
  const total = Decimal.max(0, subtotal.minus(discount)).plus(networkFee);
  const unavailableItems = rows.filter(row => row.nft.available === false);

  const applyCoupon = () => {
    const normalized = coupon.trim().toUpperCase();
    const rate = normalized === "KURIO10" ? 10 : normalized === "LANCAMENTO5" ? 5 : 0;
    setCouponRate(rate);
    setCouponMessage(rate ? `Cupom ${normalized} aplicado: ${rate}% de desconto.` : "Cupom inválido ou expirado.");
    if (rate) {
      window.localStorage.setItem("kurio-coupon-code", normalized);
      window.localStorage.setItem("kurio-coupon-rate", String(rate));
    } else {
      window.localStorage.removeItem("kurio-coupon-code");
      window.localStorage.removeItem("kurio-coupon-rate");
    }
  };

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity() || !rows.length || submitting) return;
    if (rows.some((row) => row.nft.available === false)) {
      setError("Um ou mais NFTs ficaram indisponíveis. Atualize o carrinho antes de confirmar.");
      return;
    }
    const data = new FormData(form);
    const profile = Object.fromEntries([...data.entries()].map(([key, value]) => [key, String(value)]));
    const input: CreateOrderInput = {
      items: rows.map(row => ({ slug: row.slug, quantity: row.quantity, unitPrice: row.nft.price })),
      subtotal: subtotal.toString(), discount: discount.toString(), networkFee: networkFee.toString(),
      total: total.toString(), wallet, profile,
      ...(couponRate > 0 ? { couponCode: coupon.trim().toUpperCase() } : {}),
    };
    setSubmitting(true);
    setError("");
    try {
      idempotencyKey.current ??= crypto.randomUUID();
      const order = await createOrder(input, idempotencyKey.current);
      idempotencyKey.current = null;
      setSubmittedOrder({ id: order.id, paymentStatus: order.paymentStatus });
      if (order.paymentStatus === "paid" || order.paymentStatus === "pending") {
        cartState.clearCart();
        window.localStorage.removeItem("kurio-coupon-code");
        window.localStorage.removeItem("kurio-coupon-rate");
      }
    } catch {
      setError("Não foi possível processar o pedido. Seus itens continuam no carrinho; tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return <main id="main-content" tabIndex={-1} className="kurio-page payment-page"><div className="page-shell">
    <PaymentHeader count={cartState.count} onLogin={() => setLoginOpen(true)}/>
    <div className="payment-breadcrumb"><Link to="/">Início</Link><span>/</span><Link to="/" hash="market">Mercado</Link><span>/</span><strong>Pagamento</strong></div>

    <form className="payment-layout" onSubmit={submitOrder}>
      <section className="collector-profile" aria-labelledby="collector-title">
        <h1 id="collector-title">Perfil do colecionador</h1>
        {user && <p className="checkout-account-note">Pedido associado à conta <strong>{user.email}</strong>.</p>}
        <div className="collector-fields">
          <label>Nome de exibição<span>*</span><input name="displayName" autoComplete="name" placeholder="Seu nome de exibição" defaultValue={user?.name ?? ""} required /></label>
          <label>Nome de usuário<span>*</span><input name="username" autoComplete="username" placeholder="Seu nome de usuário" required /></label>
          <label>Rede<span>*</span><select name="network" defaultValue="" required><option value="" disabled>Selecione uma rede</option><option>Ethereum</option><option>Polygon</option><option>Solana</option></select></label>
          <label>Nome do perfil<span>*</span><input name="profileName" placeholder="Nome do perfil" required /></label>
          <label>Endereço da carteira<span>*</span><input name="walletAddress" placeholder="Endereço da carteira" autoComplete="off" required /></label>
          <label>ENS ou carteira secundária (opcional)<input name="secondaryWallet" placeholder="ENS ou carteira secundária" /></label>
          <label>Tipo de carteira<span>*</span><select name="walletType" defaultValue="" required><option value="" disabled>Selecione uma carteira</option><option>MetaMask</option><option>WalletConnect</option><option>Coinbase Wallet</option></select></label>
          <label>Código de indicação<span>*</span><input name="referralCode" placeholder="Código de indicação" required /></label>
          <label>E-mail<span>*</span><input name="email" type="email" autoComplete="email" placeholder="voce@email.com" defaultValue={user?.email ?? ""} required /></label>
          <label>Nome ENS<span>*</span><select name="ensName" defaultValue=".eth" required><option value=".eth">.eth</option><option value=".crypto">.crypto</option><option value=".nft">.nft</option><option value=".wallet">.wallet</option></select></label>
        </div>
        <label className="another-wallet-check"><input type="checkbox" checked={useAnotherWallet} onChange={event => setUseAnotherWallet(event.target.checked)}/> Usar outra carteira?</label>
        {useAnotherWallet && <label className="alternate-wallet-field">Endereço da outra carteira<input name="alternateWalletAddress" placeholder="0x..." required /></label>}
        <label className="collector-note">Observação do colecionador (opcional)<textarea name="collectorNote" rows={5} placeholder="Adicione uma observação ao seu pedido..."/></label>
      </section>

      <aside className="payment-order-summary" aria-label="Resumo do pedido">
        <div className="payment-summary-heading"><h2>Seus NFTs</h2></div>
        <div className="payment-items-heading"><span>NFTs</span><span>Subtotal</span></div>
        <div className="payment-items-list">{rows.map(({ nft, quantity }) => <article className="payment-item" key={nft.slug}>
          <img src={nft.image} alt={nft.name}/>
          <div className="payment-item-info"><strong>{nft.name}</strong><small>ID do token: #{String(nft.id).padStart(4,"0")} (x {quantity})</small></div>
          <b>{money(new Decimal(nft.price).mul(quantity))} ETH</b>
        </article>)}</div>
        <div className="payment-coupon"><label htmlFor="payment-coupon-input">Tem um código promocional?</label><span> <button type="button" onClick={() => document.getElementById("payment-coupon-input")?.focus()}>Aplique aqui</button></span><div><input id="payment-coupon-input" aria-label="Código promocional" value={coupon} onChange={event => { setCoupon(event.target.value); setCouponMessage(""); }} placeholder="Código promocional..."/><button type="button" onClick={applyCoupon}>Aplicar</button></div>{couponMessage && <small className={couponRate ? "success" : "error"} role="status">{couponMessage}</small>}</div>
        <div className="payment-totals"><div><span>Subtotal</span><strong>{money(subtotal)} ETH</strong></div><div><span>Desconto do lançamento</span><strong>(-) {money(discount)} ETH</strong></div><div><span>Taxa de rede</span><strong>{money(networkFee,3)} ETH</strong></div><small>Taxa estimada</small><div className="payment-grand-total"><span>Total</span><strong>{money(total,3)} ETH</strong></div></div>
        <fieldset className="payment-wallets"><legend>Carteira e rede</legend><div className="wallet-compatible-strip"><span>METAMASK</span><i>•</i><span>WALLETCONNECT</span><i>•</i><span>COINBASE</span></div>
          {["MetaMask","Coinbase Wallet"].map(name => <label className={`payment-wallet-option ${wallet === name ? "selected" : ""}`} key={name}><input type="radio" name="paymentWallet" value={name} checked={wallet === name} onChange={() => setWallet(name)}/><span>{name}</span>{wallet === name && <CheckCircle2 size={14}/>}</label>)}
        </fieldset>
        {realtimeRevision > 0 && <p className="checkout-quote-update" role="status">Cotação atualizada em tempo real. Confira os valores antes de confirmar.</p>}
        {unavailableItems.length > 0 && <p className="checkout-error" role="alert"><AlertCircle size={15}/> {unavailableItems.map(row => row.nft.name).join(", ")} indisponível(is). Remova o item do carrinho para continuar.</p>}
        {error && <p className="checkout-error" role="alert"><AlertCircle size={15}/>{error}</p>}
        <button className="button payment-confirm" type="submit" disabled={!rows.length || submitting || unavailableItems.length > 0}>{submitting ? <><LoaderCircle className="checkout-spinner" size={15}/> Processando...</> : "Confirmar compra"}</button>
        {!rows.length && <p className="payment-empty-note">Seu carrinho está vazio. <Link to="/">Voltar ao mercado</Link>.</p>}
        <p className="checkout-disclaimer">Pagamento demonstrativo. Nenhuma cobrança real ou transação blockchain será realizada.</p>
      </aside>
    </form>

    <Footer onOpenLogin={() => setLoginOpen(true)}/>
  </div>
  {loginOpen && <LoginDialog onClose={() => setLoginOpen(false)}/>}
  {submittedOrder && <div className="payment-success-backdrop" role="presentation"><section ref={successDialogRef} className="payment-success-dialog" role="dialog" aria-modal="true" aria-labelledby="payment-success-title" tabIndex={-1}><button className="payment-success-close" type="button" onClick={() => setSubmittedOrder(null)} aria-label="Fechar"><X size={17}/></button>{submittedOrder.paymentStatus === "paid" ? <CheckCircle2 size={36}/> : <AlertCircle size={36}/>}<h2 id="payment-success-title">{submittedOrder.paymentStatus === "paid" ? "Pedido preparado!" : submittedOrder.paymentStatus === "pending" ? "Pagamento em processamento" : "Pagamento não aprovado"}</h2><p>{submittedOrder.paymentStatus === "paid" ? "Seu pedido foi registrado com sucesso. Nenhuma transação blockchain ou cobrança real foi realizada." : submittedOrder.paymentStatus === "pending" ? "Seu pedido foi salvo e aguarda confirmação. Você pode acompanhar o status no recibo; não envie outro pagamento." : "A simulação recusou o pagamento. Seus itens continuam no carrinho e você pode tentar novamente."}</p><div className="payment-order-number">{submittedOrder.id}</div>{submittedOrder.paymentStatus !== "failed" ? <><button className="button" type="button" onClick={() => void navigate({ to: "/pedidos/$orderId", params: { orderId: submittedOrder.id } })}><ReceiptText size={15}/> {submittedOrder.paymentStatus === "pending" ? "Acompanhar pedido" : "Ver recibo"}</button><Link to="/pedidos">Histórico de pedidos</Link></> : <button className="button" type="button" onClick={() => setSubmittedOrder(null)}>Tentar novamente</button>}</section></div>}
  </main>;
}
