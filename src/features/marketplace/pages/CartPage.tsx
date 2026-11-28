import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronLeft, ChevronRight, LogIn, Minus, Plus, Search, ShoppingCart, Trash2, Wallet, X } from "lucide-react";
import Decimal from "decimal.js";
import { Footer, LoginDialog } from "@/features/marketplace/components/SharedChrome";
import { nfts } from "@/features/marketplace/data/nfts";
import { useCart } from "@/features/marketplace/hooks/useCart";
import { validateCoupon } from "@/services/api/cart";
import type { CartEntry } from "@/features/marketplace/types/contracts";
import { useDialogAccessibility } from "@/features/marketplace/hooks/useDialogAccessibility";
import { Skeleton } from "@/components/ui/skeleton";


const recommendations = ["sage-nomad-001", "cosmic-bloom-018", "neon-vessel-552", "golden-hour-207", "golden-signal-160"];
const money = (value: Decimal.Value, digits = 2) => new Decimal(value).toFixed(digits);

function CartHeader({ count, onLogin }: { count: number; onLogin: () => void }) {
  return <header className="site-header cart-page-header">
    <Link className="wordmark" to="/"><img src="/favicon.svg" alt="Kurio" /></Link>
    <nav className="main-nav" aria-label="Navegação principal">
      <Link to="/">Início</Link><Link className="active" to="/" hash="market">Mercado</Link><Link to="/" hash="collections">Criadores</Link><Link to="/" hash="journal">Aprenda</Link>
    </nav>
    <div className="header-actions"><Link className="icon-button" to="/" hash="market" aria-label="Buscar"><Search size={19}/></Link><Link className="cart-link" to="/carrinho" aria-label={`Carrinho com ${count} unidades`}><ShoppingCart size={21}/><span className="cart-count">{count}</span></Link><button className="button button-small login-button" onClick={onLogin}><LogIn size={15}/> Entrar</button></div>
  </header>;
}

export function CartPage() {
  const cartState = useCart();
  const items = cartState.items;
  const couponMutation = useMutation({ mutationFn: validateCoupon });
  const [coupon, setCoupon] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [discountRate, setDiscountRate] = useState(0);
  const [walletOpen, setWalletOpen] = useState(false);
  const [walletChoice, setWalletChoice] = useState("");
  const [loginOpen, setLoginOpen] = useState(false);
  const [recommendationIndex, setRecommendationIndex] = useState(1);
  const walletDialogRef = useDialogAccessibility<HTMLElement>(() => setWalletOpen(false), walletOpen);

  const rows = useMemo(() => items.map(entry => ({ ...entry, nft: nfts.find(nft => nft.slug === entry.slug) })).filter((entry): entry is CartEntry & { nft: (typeof nfts)[number] } => Boolean(entry.nft)), [items]);
  const subtotal = useMemo(() => rows.reduce((sum, row) => sum.plus(new Decimal(row.nft.price).mul(row.quantity)), new Decimal(0)), [rows]);
  const discount = subtotal.mul(discountRate).div(100);
  const networkFee = rows.length ? new Decimal("0.016") : new Decimal(0);
  const total = Decimal.max(0, subtotal.minus(discount)).plus(networkFee);
  const count = rows.reduce((sum, row) => sum + row.quantity, 0);
  const related = recommendations.map(slug => nfts.find(nft => nft.slug === slug)).filter((nft): nft is (typeof nfts)[number] => Boolean(nft));
  const rotatedRelated = [...related.slice(recommendationIndex), ...related.slice(0, recommendationIndex)];

  const updateQuantity = (slug: string, delta: number) => cartState.updateQuantity(slug, (items.find(item => item.slug === slug)?.quantity ?? 1) + delta);
  const removeItem = (slug: string) => cartState.removeItem(slug);
  const applyCoupon = async () => {
    const normalized = coupon.trim().toUpperCase();
    try {
      const result = await couponMutation.mutateAsync({ code: normalized, subtotalEth: subtotal.toString() });
      setDiscountRate(result.discountPercent);
      setCouponMessage(`Cupom ${result.code} aplicado: ${result.discountPercent}% de desconto.`);
      window.localStorage.setItem("kurio-coupon-code", result.code);
      window.localStorage.setItem("kurio-coupon-rate", String(result.discountPercent));
    } catch {
      setDiscountRate(0);
      window.localStorage.removeItem("kurio-coupon-code");
      window.localStorage.removeItem("kurio-coupon-rate");
      setCouponMessage(normalized ? "Cupom inválido ou expirado." : "Digite um código promocional.");
    }
  };

  return <main id="main-content" tabIndex={-1} className="kurio-page cart-page"><div className="page-shell">
    <CartHeader count={count} onLogin={() => setLoginOpen(true)}/>
    <div className="cart-breadcrumb"><Link to="/">Início</Link><span>/</span><Link to="/" hash="market">Mercado</Link><span>/</span><strong>Carrinho</strong></div>
    {cartState.isError && <p className="coupon-feedback" role="alert">Não foi possível sincronizar o carrinho. Tente novamente.</p>}
    <section className="cart-main-layout" aria-label="Carrinho de compras">
      <div className="cart-table-wrap">
        <div className="cart-table-head"><span>NFTs</span><span>Preço</span><span>Edições</span><span>Total</span><span aria-hidden="true"/></div>
        {rows.length ? <div className="cart-table-body">{rows.map(({ nft, quantity }) => <article className="cart-row" key={nft.slug}>
          <div className="cart-product"><img src={nft.image} alt={nft.name}/><div><strong>{nft.name}</strong><small>ID do token: {nft.slug === "emerald-ape-042" ? "#0042" : nft.slug === "violet-nomad-314" ? "#0009" : nft.slug === "ivory-baron-088" ? "#0552" : `#${String(nft.id).padStart(4,"0")}`}</small></div></div>
          <strong className="cart-unit-price">{money(nft.price)} ETH</strong>
          <div className="cart-quantity"><button onClick={() => updateQuantity(nft.slug,-1)} aria-label={`Diminuir ${nft.name}`} disabled={quantity <= 1}><Minus size={12}/></button><span>{quantity}</span><button onClick={() => updateQuantity(nft.slug,1)} aria-label={`Aumentar ${nft.name}`}><Plus size={12}/></button></div>
          <strong className="cart-line-total">{money(new Decimal(nft.price).mul(quantity))} ETH</strong>
          <button className="cart-remove" onClick={() => removeItem(nft.slug)} aria-label={`Remover ${nft.name}`}><Trash2 size={15}/></button>
        </article>)}</div> : <div className="cart-empty"><ShoppingCart size={34}/><h2>Seu carrinho está vazio</h2><p>Explore o mercado e encontre sua próxima peça favorita.</p><Link className="button" to="/" hash="market">Explorar NFTs <ArrowRight size={14}/></Link></div>}
      </div>
      <aside className="cart-wallet-summary" aria-busy={cartState.isFetching}>
        {cartState.isFetching ? <div role="status" aria-label="Carregando resumo do carrinho" className="space-y-4">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="mt-8 h-12 w-full" />
        </div> : <>
        <h1>Resumo da carteira</h1>
        {cartState.isLoading ? <div className="cart-summary-skeleton" role="status" aria-label="Carregando resumo do carrinho">
          <Skeleton className="mb-4 h-4 w-2/3" />
          <Skeleton className="mb-3 h-10 w-full" />
          <Skeleton className="mb-3 h-4 w-full" />
          <Skeleton className="mb-3 h-4 w-5/6" />
          <Skeleton className="mt-6 h-12 w-full" />
        </div> : <>
        <label className="coupon-label" htmlFor="cart-coupon">Código promocional</label>
        <div className="coupon-row"><input id="cart-coupon" value={coupon} onChange={event => { setCoupon(event.target.value); setCouponMessage(""); }} placeholder="Digite o código promocional..."/><button onClick={applyCoupon}>Aplicar</button></div>
        {couponMessage && <p className={`coupon-feedback ${discountRate ? "success" : ""}`} role="status">{couponMessage}</p>}
        <div className="cart-totals"><div><span>Subtotal</span><strong>{money(subtotal)} ETH</strong></div><div><span>Desconto do lançamento</span><strong>(-) {money(discount)} ETH</strong></div><div><span>Taxa de rede</span><strong>{money(networkFee,3)} ETH</strong></div><small>Taxa estimada</small><div className="cart-grand-total"><span>Total</span><strong>{money(total,3)} ETH</strong></div></div>
        <Link className={`button cart-finalize ${!rows.length ? "is-disabled" : ""}`} aria-disabled={!rows.length} to="/pagamento" onClick={event => { if (!rows.length) event.preventDefault(); }}>Conectar e finalizar</Link>
        <Link className="continue-shopping" to="/" hash="market">Continuar explorando</Link>
        </>}
        </>}
      </aside>
    </section>
    <section className="cart-recommendations">
      <div className="cart-recommendation-heading"><h2>Colecionadores também viram</h2><div><button aria-label="Recomendações anteriores" onClick={() => setRecommendationIndex(index => (index + 2) % 3)}><ChevronLeft size={15}/></button><button aria-label="Próximas recomendações" onClick={() => setRecommendationIndex(index => (index + 1) % 3)}><ChevronRight size={15}/></button></div></div>
      <div className="cart-recommendation-grid">{rotatedRelated.map(nft => <Link className="cart-recommendation-card" key={nft.slug} to="/nft/$slug" params={{slug:nft.slug}}><img src={nft.image} alt={nft.name} loading={rotatedRelated.indexOf(nft) === 0 ? "eager" : "lazy"} fetchPriority={rotatedRelated.indexOf(nft) === 0 ? "high" : "auto"} decoding="async"/><strong>{nft.name}</strong><b>{money(nft.price)} ETH</b></Link>)}</div>
      <div className="cart-recommendation-dots" aria-label={`Grupo ${recommendationIndex + 1} de recomendações`}>{[0,1,2].map(index => <button key={index} className={recommendationIndex === index ? "active" : ""} onClick={() => setRecommendationIndex(index)} aria-label={`Selecionar grupo ${index + 1}`}/>)}</div>
    </section>
    <Footer onOpenLogin={() => setLoginOpen(true)}/>
  </div>
  {loginOpen && <LoginDialog onClose={() => setLoginOpen(false)}/>}
  {walletOpen && <div className="wallet-modal-backdrop" role="presentation" onClick={() => setWalletOpen(false)}><section ref={walletDialogRef} className="wallet-modal" role="dialog" aria-modal="true" aria-labelledby="wallet-modal-title" tabIndex={-1} onClick={event => event.stopPropagation()}><button className="wallet-modal-close" onClick={() => setWalletOpen(false)} aria-label="Fechar"><X size={17}/></button><Wallet size={28}/><h2 id="wallet-modal-title">Conectar carteira</h2><p>Escolha uma carteira para continuar. Nesta versão, a conexão é demonstrativa e não solicita acesso a uma carteira real.</p>{["MetaMask","WalletConnect","Coinbase Wallet"].map(name => <button className="wallet-option" key={name} onClick={() => setWalletChoice(name)}><span>{name}</span>{walletChoice === name ? <Check size={16}/> : <ArrowRight size={15}/>}</button>)}{walletChoice && <p className="wallet-demo-status" role="status">{walletChoice} selecionada para a demonstração. A integração real será conectada na etapa de checkout.</p>}</section></div>}
  </main>;
}
