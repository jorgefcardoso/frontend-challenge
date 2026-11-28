import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight,
  Heart, LogIn, Search, ShoppingCart, SlidersHorizontal, Trash2, X,
} from "lucide-react";

import Decimal from "decimal.js";
import { nfts as seedNfts, type Nft } from "@/features/marketplace/data/nfts";
import { useNfts } from "@/features/marketplace/hooks/useMarketplaceQueries";
import type { NftQuery } from "@/services/api/nfts";
import { useCart } from "@/features/marketplace/hooks/useCart";
import { useAuth } from "@/features/auth/auth-context";
import { Footer, LoginDialog } from "@/features/marketplace/components/SharedChrome";
export { Footer, LoginDialog } from "@/features/marketplace/components/SharedChrome";
import { useFavorites } from "@/features/account/hooks/useAccountData";
import { useDialogAccessibility } from "@/features/marketplace/hooks/useDialogAccessibility";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const heroSlides = [
  { image: "/images/ape-emerald.webp", eyebrow: "Bem-vindo à Kurio", title: <>SEJA DONO DO FUTURO<br />DA ARTE DIGITAL</>, description: "Descubra NFTs selecionados de criadores emergentes e consagrados. Colecione arte digital rara, apoie artistas e tenha uma parte da cultura da internet." },
  { image: "/images/ape-sage-card.webp", eyebrow: "Coleções extraordinárias", title: <>ENCONTRE SUA PRÓXIMA<br />PEÇA FAVORITA</>, description: "Explore coleções exclusivas, descubra novos artistas e encontre NFTs que contam histórias únicas." },
  { image: "/images/ape-dark-card.webp", eyebrow: "Arte digital selecionada", title: <>COLECIONE O QUE É<br />ÚNICO E RARO</>, description: "Entre em um universo de criatividade, autenticidade e colecionáveis digitais selecionados." },
];

const categories = ["Arte digital", "Fotografia", "Música", "Arte 3D", "Colecionáveis", "Generativa", "Jogos", "Assinaturas", "Utilidade"];
const categoryCounts = [33, 12, 65, 39, 23, 17, 19, 13, 18];
const networkCounts = { Ethereum: 118, Polygon: 178, Solana: 86 };
const MIN_ETH = 0.02;
const MAX_ETH = 12.3;
const EMPTY_NFTS: Nft[] = [];

function Artwork({ kind, image, large = false, priority = false }: { kind: string; image: string; large?: boolean; priority?: boolean }) {
  return <div className={`artwork ${kind} ${large ? "artwork-large" : ""}`}>
    <img
      src={image}
      alt="Arte NFT colecionável"
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
    />
  </div>;
}

function Header({ cartCount, onOpenLogin }: { cartCount: number; onOpenLogin: () => void }) {
  const { user, logout } = useAuth();
  return <header className="site-header">
    <a className="wordmark" href="#top" aria-label="KURIO início"><img src="/favicon.svg" alt="Kurio" /></a>
    <nav className="main-nav" aria-label="Navegação principal">
      <a className="active" href="#top">Início</a><a href="#market">Mercado</a><a href="#collections">Criadores</a><a href="#journal">Aprenda</a>
    </nav>
    <div className="header-actions">
      <button className="icon-button" aria-label="Buscar" onClick={() => document.getElementById("nft-search")?.focus()}><Search size={20} strokeWidth={1.8} /></button>
      <Link className="cart-link" to="/carrinho" aria-label={`Abrir carrinho, ${cartCount} itens`}>
        <ShoppingCart size={22} strokeWidth={1.8} /><span className="cart-count">{cartCount}</span>
      </Link>
      {user ? <><Link className="profile-link" to="/perfil">{user.name}</Link><Link className="profile-link" to="/favoritos">Favoritos</Link><button className="button button-small login-button" onClick={() => void logout()}>Sair</button></> : <button className="button button-small login-button" onClick={onOpenLogin}><LogIn size={16} strokeWidth={1.8} /><span>Entrar</span></button>}
    </div>
  </header>;
}

function Filters({
  selected, onSelect, networks, onNetworksChange, priceDraft, onPriceDraftChange, onApplyPrice, appliedPrice,
}: {
  selected: string;
  onSelect: (value: string) => void;
  networks: string[];
  onNetworksChange: (value: string) => void;
  priceDraft: [number, number];
  onPriceDraftChange: (value: [number, number]) => void;
  onApplyPrice: () => void;
  appliedPrice: [number, number];
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const setMin = (value: number) => onPriceDraftChange([Math.min(value, priceDraft[1] - 0.01), priceDraft[1]]);
  const setMax = (value: number) => onPriceDraftChange([priceDraft[0], Math.max(value, priceDraft[0] + 0.01)]);
  const toggleNetwork = (name: string) => onNetworksChange(name);

  return <aside className="sidebar">
    <button className="filter-mobile filter-mobile-toggle" onClick={() => setMobileOpen(open => !open)} aria-expanded={mobileOpen}><SlidersHorizontal size={16} /> Filtros <span>{mobileOpen ? "−" : "+"}</span></button>
    <div className={`filter-panel ${mobileOpen ? "filter-panel-open" : ""}`}>
      <section className="filter-section"><h3>Coleções</h3><div className="filter-list">
        {categories.map((category, index) => <button key={category} className={`filter-option ${selected === category ? "selected" : ""}`} onClick={() => onSelect(selected === category ? "Todas" : category)} aria-pressed={selected === category}><span>{category}</span><small>({categoryCounts[index]})</small></button>)}
      </div></section>
      <section className="filter-section"><h3>Faixa de preço</h3><div className="price-range">
        <div className="dual-range" style={{ "--range-start": `${((priceDraft[0] - MIN_ETH) / (MAX_ETH - MIN_ETH)) * 100}%`, "--range-end": `${((priceDraft[1] - MIN_ETH) / (MAX_ETH - MIN_ETH)) * 100}%` } as CSSProperties}>
          <div className="dual-range-track" /><div className="dual-range-selected" />
          <input aria-label="Preço mínimo no controle deslizante" type="range" min={MIN_ETH} max={MAX_ETH} step="0.01" value={priceDraft[0]} onChange={event => setMin(Number(event.target.value))} />
          <input aria-label="Preço máximo no controle deslizante" type="range" min={MIN_ETH} max={MAX_ETH} step="0.01" value={priceDraft[1]} onChange={event => setMax(Number(event.target.value))} />
        </div>
        <div className="price-values">
          <label>De <input aria-label="Preço mínimo em ETH" type="number" min={MIN_ETH} max={priceDraft[1] - 0.01} step="0.01" value={priceDraft[0].toFixed(2)} onChange={event => setMin(Number(event.target.value))} /></label>
          <label>Até <input aria-label="Preço máximo em ETH" type="number" min={priceDraft[0] + 0.01} max={MAX_ETH} step="0.01" value={priceDraft[1].toFixed(2)} onChange={event => setMax(Number(event.target.value))} /></label>
        </div>
        <p>Preço: {appliedPrice[0].toFixed(2).replace(".", ",")} - {appliedPrice[1].toFixed(2).replace(".", ",")} ETH</p>
        <Button type="button" variant="default" size="sm" className="button apply-button" onClick={onApplyPrice}>Aplicar</Button>
      </div></section>
      <section className="filter-section"><h3>Rede</h3><div className="filter-list network-list">{Object.entries(networkCounts).map(([name, count]) => <label className="network-option" key={name}>
        <input type="checkbox" checked={networks.includes(name)} onChange={() => toggleNetwork(name)} /><span>{name}</span><small>({count})</small>
      </label>)}</div></section>
    </div>
    <section className="featured-banner"><p className="eyebrow">NFT EM DESTAQUE</p><h3>OFERTA LIMITADA</h3><Artwork kind="ape-purple" image="/images/ape-sage-card.webp" large /><div className="featured-price"><span>Sage Nomad</span><strong>0.99 ETH</strong></div></section>
  </aside>;
}

function NftCard({ nft, onFavorite, favorite, favoriteDisabled, onAdd }: { nft: Nft; favorite: boolean; favoriteDisabled: boolean; onFavorite: () => void; onAdd: () => void }) {
  return <article className="nft-card">
    <Link className="nft-card-detail-link" to="/nft/$slug" params={{ slug: nft.slug }} aria-label={`Ver detalhes de ${nft.name}`}>
      <div className="nft-art-wrap"><Artwork kind={nft.art} image={nft.image} />{nft.badge && <span className="rare-badge">{nft.badge}</span>}</div>
      <div className="nft-meta"><div><h3>{nft.name}</h3><p>{nft.creator}</p></div></div>
      <div className="nft-price"><strong>{new Decimal(nft.price).toFixed(2)} ETH</strong><span>Último preço</span></div>
    </Link>
    <div className="nft-card-actions"><button className={`favorite-button ${favorite ? "is-favorite" : ""}`} aria-label={favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"} disabled={favoriteDisabled} onClick={onFavorite}><Heart size={16} fill={favorite ? "currentColor" : "none"} /></button><button className="add-button" aria-label={`Adicionar ${nft.name} ao carrinho`} onClick={onAdd}><ShoppingCart size={15} /></button></div>
  </article>;
}

function CartPanel({ items, onClose, onRemove }: { items: Array<{ nft: Nft; quantity: number }>; onClose: () => void; onRemove: (id: number) => void }) {
  const dialogRef = useDialogAccessibility<HTMLElement>(onClose);
  const total = items.reduce((sum, item) => sum.plus(new Decimal(item.nft.price).mul(item.quantity)), new Decimal(0));
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialogRef} className="side-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" tabIndex={-1}>
      <div className="dialog-heading"><div><p className="eyebrow">KURIO</p><h2 id="cart-title">Carrinho de NFTs <span>({count})</span></h2></div><button className="close-button" onClick={onClose} aria-label="Fechar carrinho"><X /></button></div>
      {items.length ? <><div className="cart-items">{items.map(({ nft, quantity }) => <article className="cart-item" key={nft.id}><img src={nft.image} alt=""/><div className="cart-item-info"><strong>{nft.name}</strong><small>{nft.creator} · Quantidade: {quantity}</small><b>{new Decimal(nft.price).mul(quantity).toFixed(2)} ETH</b></div><button className="remove-item" onClick={() => onRemove(nft.id)} aria-label={`Remover ${nft.name}`}><Trash2 size={16}/></button></article>)}</div><div className="cart-summary"><div><span>Subtotal</span><strong>{total.toFixed(2)} ETH</strong></div><button className="button checkout-button" onClick={onClose}>Continuar para pagamento <ArrowRight size={15}/></button></div></> : <div className="empty-cart"><ShoppingCart size={34}/><h3>Seu carrinho está vazio</h3><p>Explore o catálogo e adicione seus NFTs favoritos.</p><button className="button" onClick={onClose}>Explorar NFTs</button></div>}
    </section>
  </div>;
}

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate({ from: "/" });
  const searchParams = useSearch({ from: "/" });
  const category = searchParams.category || "Todas";
  const networks = searchParams.networks ? searchParams.networks.split(",").filter(Boolean) : [];
  const query = searchParams.q || "";
  const sort = searchParams.sort || "recent";
  const page = searchParams.page || 1;
  const pageSize = 9;
  const minPrice = searchParams.min || MIN_ETH.toFixed(2);
  const maxPrice = searchParams.max || MAX_ETH.toFixed(2);
  const appliedPrice: [number, number] = [Number(minPrice), Number(maxPrice)];
  const [priceDraft, setPriceDraft] = useState<[number, number]>(appliedPrice);
  const tab = searchParams.view || "Todos os NFTs";
  const updateSearch = (patch: Partial<{ q: string; category: string; networks: string; min: string; max: string; sort: string; view: string; page: number }>) => {
    void navigate({ search: previous => ({ ...previous, ...patch, page: patch.page ?? 1 }), replace: true });
  };
  useEffect(() => {
    setPriceDraft([Number(minPrice), Number(maxPrice)]);
  }, [minPrice, maxPrice]);
  const apiParams: NftQuery = {
    search: query || undefined,
    category: category === "Todas" ? undefined : category,
    networks,
    minPrice,
    maxPrice,
    sort,
    page,
    pageSize,
  };
  const catalogQuery = useNfts(apiParams);
  const nfts = catalogQuery.data?.items ?? EMPTY_NFTS;
  const favoriteState = useFavorites();
  const cartState = useCart();
  const [heroIndex, setHeroIndex] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [showCartNotice, setShowCartNotice] = useState(false);
  const heroSlide = heroSlides[heroIndex];



  useEffect(() => { if (window.location.hash === "#cart") setCartOpen(true); }, []);

  useEffect(() => {
    // A regressão visual usa um estado fixo para produzir capturas reproduzíveis.
    // A navegação normal mantém o carrossel automático.
    if (window.localStorage.getItem("kurio-visual-regression") === "1") return;
    const timer = window.setInterval(() => setHeroIndex(index => (index + 1) % heroSlides.length), 6000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") { setCartOpen(false); setLoginOpen(false); } };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const visibleNfts = useMemo(() => nfts.filter(nft => !nft.cartOnly), [nfts]);
  const cartItems = useMemo(() => cartState.items.map(entry => ({ ...entry, nft: seedNfts.find(nft => nft.slug === entry.slug) })).filter((item): item is typeof item & { nft: Nft } => Boolean(item.nft)), [cartState.items]);
  const toggleFavorite = (slug: string) => { if (!user) { setLoginOpen(true); return; } favoriteState.toggle(slug); };
  const addToCart = (id: number) => { const nft = seedNfts.find(item => item.id === id); if (!nft) return; cartState.addItem(nft.slug); setShowCartNotice(true); };
  const toggleNetwork = (name: string) => {
    const next = networks.includes(name) ? networks.filter(item => item !== name) : [...networks, name];
    updateSearch({ networks: next.join(",") });
  };

  return <main id="main-content" tabIndex={-1} className="kurio-page">
    <div id="top" className="page-shell"><Header cartCount={cartState.count} onOpenLogin={() => setLoginOpen(true)} />
      <section className="hero-section" aria-label="Destaques da Kurio">
        <div className="hero-copy"><p className="welcome">{heroSlide.eyebrow}</p><h1>{heroSlide.title}</h1><p className="hero-description">{heroSlide.description}</p><a href="#market" className="button hero-button">EXPLORAR</a>
          <div className="hero-dots" role="group" aria-label="Selecionar destaque">{heroSlides.map((slide, index) => <button key={slide.image} type="button" className={heroIndex === index ? "active" : ""} aria-label={`Mostrar destaque ${index + 1}`} aria-pressed={heroIndex === index} onClick={() => setHeroIndex(index)} />)}</div>
        </div><div className="hero-art"><Artwork kind="ape-emerald" large priority image={heroSlide.image} /></div>
      </section>
      <section id="market" className="market-layout">
        <Filters selected={category} onSelect={value => updateSearch({ category: value === "Todas" ? "" : value })} networks={networks} onNetworksChange={toggleNetwork} priceDraft={priceDraft} onPriceDraftChange={setPriceDraft} onApplyPrice={() => updateSearch({ min: priceDraft[0].toFixed(2), max: priceDraft[1].toFixed(2) })} appliedPrice={appliedPrice}/>
        <div className="catalog"><div className="catalog-toolbar"><div className="catalog-tabs">{["Todos os NFTs", "Novos lançamentos", "Em alta"].map(item => <button key={item} className={tab === item ? "active" : ""} onClick={() => updateSearch({ view: item, sort: item === "Em alta" ? "trending" : item === "Novos lançamentos" ? "recent" : "recent" })}>{item}</button>)}</div><label className="sort-control">Ordenar por: <select value={sort === "trending" ? "recent" : sort} onChange={event => updateSearch({ view: "Todos os NFTs", sort: event.target.value })}><option value="recent">Listados recentemente</option><option value="price-low">Menor preço</option><option value="price-high">Maior preço</option></select><ArrowDown size={13}/></label></div>
          <div className="search-row"><label className="search-field"><Search size={15}/><input id="nft-search" value={query} onChange={event => updateSearch({ q: event.target.value })} placeholder="Buscar NFTs, coleções ou criadores..." aria-label="Buscar NFTs, coleções ou criadores..."/></label></div>
          {catalogQuery.isError && <p className="empty-state" role="alert">Não foi possível carregar o catálogo. Tente novamente.</p>}
          {catalogQuery.isLoading && <div className="nft-grid" role="status" aria-label="Carregando catálogo">
            {Array.from({ length: 6 }, (_, index) => <div className="nft-card" key={`catalog-skeleton-${index}`}>
              <Skeleton className="aspect-square w-full rounded-lg" />
              <Skeleton className="mt-3 h-3 w-3/4" />
              <Skeleton className="mt-2 h-3 w-1/2" />
              <Skeleton className="mt-3 h-4 w-1/3" />
            </div>)}
          </div>}
          <div className="nft-grid">{visibleNfts.map(nft => <NftCard key={nft.id} nft={nft} favorite={favoriteState.favorites.includes(nft.slug)} favoriteDisabled={favoriteState.loading} onFavorite={() => toggleFavorite(nft.slug)} onAdd={() => addToCart(nft.id)}/>)}</div>
          {!catalogQuery.isLoading && visibleNfts.length === 0 && <p className="empty-state">Nenhum NFT encontrado. Ajuste os filtros ou tente outra busca.</p>}
          {catalogQuery.data && catalogQuery.data.total > pageSize && <div className="pagination" aria-label="Paginação"><button aria-label="Página anterior" disabled={page <= 1} onClick={() => updateSearch({ page: page - 1 })}><ChevronLeft size={15}/></button>{Array.from({ length: Math.ceil(catalogQuery.data.total / pageSize) }, (_, index) => index + 1).map(number => <button key={number} className={page === number ? "active" : ""} aria-current={page === number ? "page" : undefined} onClick={() => updateSearch({ page: number })}>{number}</button>)}<button aria-label="Próxima página" disabled={page >= Math.ceil(catalogQuery.data.total / pageSize)} onClick={() => updateSearch({ page: page + 1 })}><ChevronRight size={15}/></button></div>}
        </div>
      </section>
      <section id="collections" className="promo-row"><article><Artwork kind="ape-emerald" image="/images/ape-emerald-card.webp"/><div><h3>Lançamentos genéticos<br/>de edição limitada</h3><p>Seleção de obras exclusivas e colecionáveis criadas por artistas em ascensão.</p><a className="button" href="#market">Explorar <ArrowUpRight size={13}/></a></div></article><article><Artwork kind="ape-dark" image="/images/ape-dark-card.webp"/><div><h3>Arte digital selecionada<br/>e muito mais</h3><p>Coleções raras e NFTs únicos, cuidadosamente escolhidos para você.</p><a className="button" href="#market">Explorar <ArrowUpRight size={13}/></a></div></article></section>
      <section id="journal" className="journal">
        <div className="section-heading"><h2>Diário da Cunhagem</h2><p>Histórias, guias e insights para colecionadores sobre o universo da propriedade digital.</p></div>
        <div className="journal-grid">
          <article><Artwork kind="ape-dark" image="/images/ape-dark-card.webp"/><div className="journal-copy"><small>12 de setembro&nbsp; | &nbsp;Leitura de 6 min</small><h3>Como funciona a propriedade de NFTs</h3><p>Aprenda a colecionar, negociar e verificar ativos digitais.</p><a href="#market">Ler mais <ArrowRight size={12}/></a></div></article>
          <article><Artwork kind="ape-emerald" image="/images/ape-emerald-card.webp"/><div className="journal-copy"><small>13 de setembro&nbsp; | &nbsp;Leitura de 2 min</small><h3>10 artistas digitais para acompanhar</h3><p>Conheça criadores que moldam a cultura digital.</p><a href="#collections">Ler mais <ArrowRight size={12}/></a></div></article>
          <article><Artwork kind="ape-purple" image="/images/ape-sage-card.webp"/><div className="journal-copy"><small>15 de setembro&nbsp; | &nbsp;Leitura de 3 min</small><h3>Raridade, atributos e procedência</h3><p>Entenda raridade, procedência, direitos autorais e utilidade.</p><a href="#market">Ler mais <ArrowRight size={12}/></a></div></article>
          <article><Artwork kind="ape-gold" image="/images/ape-gold.webp"/><div className="journal-copy"><small>15 de setembro&nbsp; | &nbsp;Leitura de 2 min</small><h3>Como proteger sua carteira</h3><p>Proteja sua carteira, seus ativos e sua identidade.</p><a href="#market">Ler mais <ArrowRight size={12}/></a></div></article>
        </div>
      </section>
      <Footer onOpenLogin={() => setLoginOpen(true)}/>
    </div>
    {cartOpen && <CartPanel items={cartItems} onClose={() => setCartOpen(false)} onRemove={id => { const nft = seedNfts.find(item => item.id === id); if (nft) cartState.removeItem(nft.slug); }}/>}
    {loginOpen && <LoginDialog onClose={() => setLoginOpen(false)}/>}
    {showCartNotice && <div className="cart-toast" role="status"><Check size={15}/> NFT adicionado ao carrinho <button onClick={() => { setShowCartNotice(false); setCartOpen(true); }}>Ver carrinho</button><button aria-label="Fechar aviso" onClick={() => setShowCartNotice(false)}>×</button></div>}
  </main>;
}
