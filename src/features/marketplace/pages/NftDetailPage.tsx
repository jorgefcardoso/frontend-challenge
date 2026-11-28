import { useState } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Heart, Linkedin, LogIn, Mail, Search, ShoppingCart, Star, Twitter, ZoomIn } from "lucide-react";
import { Footer, LoginDialog } from "@/features/marketplace/components/SharedChrome";
import { useDialogAccessibility } from "@/features/marketplace/hooks/useDialogAccessibility";
import { nfts as seedNfts } from "@/features/marketplace/data/nfts";
import Decimal from "decimal.js";
import { useNft, useNfts } from "@/features/marketplace/hooks/useMarketplaceQueries";
import { useCart } from "@/features/marketplace/hooks/useCart";
import { useFavorites } from "@/features/account/hooks/useAccountData";
import { useAuth } from "@/features/auth/auth-context";
import { Skeleton } from "@/components/ui/skeleton";

const detailContent: Record<string, {
  description: string; edition: string; token: string; collection: string; attributes: string[];
  rating: number; reviews: number; network: string; contract: string; royalty: string;
  accent: string; serial: string; related: string[];
}> = {
  "emerald-ape-042": { description: "Um colecionável digital finalizado à mão da coleção Kurio Editions, verificado na Ethereum, com arte desbloqueável e acesso para colecionadores.", edition: "1/50", token: "#0042", collection: "Kurio Apes", attributes: ["Óculos: Esmeralda", "Jaqueta: Varsity", "Fundo: Marfim", "Raridade: Raro"], rating: 4.8, reviews: 19, network: "Ethereum", contract: "0x7A42...19E8", royalty: "5% nas vendas secundárias", accent: "Esmeralda", serial: "042", related: ["sage-nomad-001", "cosmic-bloom-018", "neon-vessel-552", "golden-hour-207", "golden-signal-160"] },
  "sage-nomad-001": { description: "Uma peça contemplativa da série Sage Nomads. O viajante de chapéu explora mundos desconhecidos e representa curiosidade, experiência e descoberta.", edition: "1/25", token: "#0001", collection: "Sage Nomads", attributes: ["Chapéu: Explorador", "Manto: Violeta", "Expressão: Serena", "Raridade: Incomum"], rating: 4.7, reviews: 12, network: "Polygon", contract: "0x91BC...A210", royalty: "4% nas vendas secundárias", accent: "Violeta", serial: "001", related: ["cosmic-bloom-018", "violet-seed-214", "emerald-ape-042", "every-dawn-083", "golden-drift-310"] },
  "neon-vessel-552": { description: "Retrato de edição limitada que combina elegância e atitude. Uma peça da Neon Lab com identidade visual marcante e procedência registrada.", edition: "1/80", token: "#0552", collection: "Neon Lab", attributes: ["Traje: Marfim", "Gola: Verde escuro", "Acessório: Argola", "Raridade: Épico"], rating: 4.9, reviews: 27, network: "Ethereum", contract: "0x552A...B883", royalty: "5% nas vendas secundárias", accent: "Neon", serial: "552", related: ["emerald-ape-042", "every-dawn-083", "sage-nomad-001", "golden-hour-207", "cosmic-bloom-018"] },
  "cosmic-bloom-018": { description: "Uma composição da Cosmic Garden que celebra crescimento e transformação. Cada detalhe foi pensado para formar uma peça única da coleção.", edition: "1/40", token: "#0018", collection: "Cosmic Garden", attributes: ["Série: Bloom", "Paleta: Lavanda", "Forma: Orgânica", "Raridade: Incomum"], rating: 4.6, reviews: 14, network: "Solana", contract: "So1a...C018", royalty: "5% nas vendas secundárias", accent: "Cosmic", serial: "018", related: ["violet-seed-214", "sage-nomad-001", "emerald-ape-042", "golden-drift-310", "every-dawn-083"] },
  "violet-seed-214": { description: "Uma variação botânica e digital da Violet Works. O personagem simboliza novas ideias e o potencial de uma comunidade criativa.", edition: "1/60", token: "#0214", collection: "Violet Works", attributes: ["Série: Seed", "Manto: Violeta", "Chapéu: Sage", "Raridade: Raro"], rating: 4.8, reviews: 21, network: "Polygon", contract: "0xV214...19F0", royalty: "4% nas vendas secundárias", accent: "Violet", serial: "214", related: ["cosmic-bloom-018", "sage-nomad-001", "golden-hour-207", "emerald-ape-042", "golden-signal-160"] },
  "every-dawn-083": { description: "Every Dawn registra a força dos recomeços. Um retrato sóbrio da Dawn Collective, criado para colecionadores que valorizam personalidade e presença.", edition: "1/35", token: "#0083", collection: "Dawn Collective", attributes: ["Traje: Alfaiataria", "Gola: Verde", "Expressão: Calma", "Raridade: Raro"], rating: 4.7, reviews: 16, network: "Ethereum", contract: "0xD083...DAWN", royalty: "5% nas vendas secundárias", accent: "Dawn", serial: "083", related: ["neon-vessel-552", "emerald-ape-042", "sage-nomad-001", "golden-hour-207", "violet-seed-214"] },
  "golden-hour-207": { description: "Uma edição dourada da Golden Hour. O retrato com fones verdes representa ritmo, criatividade e a energia da cultura digital.", edition: "1/50", token: "#0207", collection: "Golden Hour", attributes: ["Fones: Verde", "Pelagem: Dourada", "Jaqueta: Marfim", "Raridade: Raro"], rating: 4.9, reviews: 31, network: "Solana", contract: "So1a...GH207", royalty: "5% nas vendas secundárias", accent: "Golden", serial: "207", related: ["golden-signal-160", "golden-drift-310", "emerald-ape-042", "neon-vessel-552", "sage-nomad-001"] },
  "golden-signal-160": { description: "Golden Signal é uma edição da coleção Golden Hour com identidade própria, metadados exclusivos e posição independente no catálogo.", edition: "1/30", token: "#0160", collection: "Golden Hour", attributes: ["Fones: Verde", "Pelagem: Dourada", "Sinal: Frequência 160", "Raridade: Lendário"], rating: 5.0, reviews: 24, network: "Ethereum", contract: "0xGH16...0160", royalty: "5% nas vendas secundárias", accent: "Signal", serial: "160", related: ["golden-hour-207", "golden-drift-310", "violet-seed-214", "emerald-ape-042", "cosmic-bloom-018"] },
  "golden-drift-310": { description: "Golden Drift completa a trilogia dourada com atributos e identificação próprios. Uma peça independente mesmo compartilhando a arte-base da coleção.", edition: "1/75", token: "#0310", collection: "Golden Hour", attributes: ["Fones: Verde", "Pelagem: Dourada", "Série: Drift", "Raridade: Comum"], rating: 4.5, reviews: 9, network: "Polygon", contract: "0xGH31...0310", royalty: "4% nas vendas secundárias", accent: "Drift", serial: "310", related: ["golden-hour-207", "golden-signal-160", "sage-nomad-001", "every-dawn-083", "neon-vessel-552"] },
};

function DetailHeader({ cartCount, onOpenLogin }: { cartCount: number; onOpenLogin: () => void }) {
  const { user } = useAuth();
  return <header className="site-header detail-header"><Link className="wordmark" to="/"><img src="/favicon.svg" alt="Kurio" /></Link><nav className="main-nav" aria-label="Navegação principal"><Link to="/">Início</Link><Link className="active" to="/" hash="market">Mercado</Link><Link to="/" hash="collections">Criadores</Link><Link to="/" hash="journal">Aprenda</Link></nav><div className="header-actions"><Link className="icon-button" to="/" hash="market" aria-label="Buscar"><Search size={19}/></Link><Link className="cart-link" to="/carrinho" aria-label={`Carrinho, ${cartCount} itens`}><ShoppingCart size={21}/><span className="cart-count">{cartCount}</span></Link>{user ? <><Link className="profile-link" to="/perfil">{user.name}</Link><Link className="profile-link" to="/favoritos">Favoritos</Link></> : <button className="button button-small login-button" onClick={onOpenLogin}> <LogIn size={15}/> Entrar</button>}</div></header>;
}

export function NftDetailPage() {
  const { slug } = useParams({ from: "/nft/$slug" });
  const nftQuery = useNft(slug);
  const catalogQuery = useNfts();
  const cartState = useCart();
  const favoriteState = useFavorites();
  const { user } = useAuth();
  const nft = nftQuery.data ?? seedNfts.find(item => item.slug === slug);
  const nfts = catalogQuery.data?.items ?? seedNfts;
  const content = detailContent[slug];
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"details" | "reviews">("details");
  const [zoomOpen, setZoomOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const zoomDialogRef = useDialogAccessibility<HTMLDivElement>(() => setZoomOpen(false), zoomOpen);



  // Keep known NFT routes on their seeded content while the API request resolves.
  // This avoids replacing a short loading skeleton with the full product layout,
  // which caused a large layout shift on first mobile navigation.
  if (!nft && nftQuery.isLoading) return <main id="main-content" tabIndex={-1} className="kurio-page">
    <div className="page-shell">
      <Skeleton className="mb-6 h-8 w-40" />
      <div className="grid gap-8 md:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-lg" />
        <div className="space-y-4">
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-10 w-4/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="mt-8 h-14 w-full" />
        </div>
      </div>
    </div>
  </main>;

  if (!nft || !content) return <main id="main-content" tabIndex={-1} className="kurio-page"><div className="page-shell detail-not-found"><h1>NFT não encontrado</h1><p>Este item não existe no catálogo da Kurio.</p><Link className="button" to="/">Voltar ao mercado</Link></div></main>;

  const images = [nft.image, nft.image, nft.image, nft.image];
  const related = content.related.map(item => nfts.find(entry => entry.slug === item)).filter((item): item is typeof nfts[number] => Boolean(item));
  const addToCart = () => {
    cartState.addItem(nft.slug, quantity);
    setAdded(true);
  };

  return <main id="main-content" tabIndex={-1} className="kurio-page detail-page"><link rel="preload" as="image" href={nft.image} fetchPriority="high" /><div className="page-shell"><DetailHeader cartCount={cartState.count} onOpenLogin={() => setLoginOpen(true)}/>
    <div className="detail-breadcrumb"><Link to="/">Início</Link><span>/</span><Link to="/" hash="market">Mercado</Link><span>/</span><strong>{nft.name}</strong></div>
    <section className="detail-product">
      <div className="detail-gallery"><div className="detail-thumbnails">{images.map((image, index) => <button key={`${nft.slug}-thumb-${index}`} className={activeImage === index ? "active" : ""} onClick={() => setActiveImage(index)} aria-label={`Ver imagem ${index + 1}`}><img src={image} alt={`${nft.name} miniatura ${index + 1}`} loading="lazy" decoding="async" style={{ objectPosition: ["center", "48% 35%", "center 55%", "52% 45%"][index] }}/></button>)}</div><div className="detail-main-art"><img src={images[activeImage]} alt={nft.name} fetchPriority="high" loading="eager" decoding="async" style={{ objectPosition: ["center", "48% 35%", "center 55%", "52% 45%"][activeImage] }}/><button className="zoom-trigger" onClick={() => setZoomOpen(true)} aria-label="Ampliar imagem"><ZoomIn size={19}/></button></div></div>
      <div className="detail-summary"><h1>{nft.name}</h1><div className="detail-price-rating"><strong>{new Decimal(nft.price).toFixed(2)} ETH</strong><span className="detail-stars" role="img" aria-label={`${content.rating} de 5 estrelas`}>{Array.from({length:5},(_,i)=><Star key={i} size={13} fill={i < Math.round(content.rating) ? "currentColor" : "none"}/>)}</span><small>{content.reviews} avaliações de colecionadores</small></div>
        <div className="detail-description"><h2>Sobre este NFT:</h2><p>{content.description}</p></div><div className="detail-edition"><h2>Edição:</h2><div><span>{content.edition}</span><span>1/10</span><span>1/{content.serial}</span><span className="edition-status">ABERTA</span></div></div>
        <div className="detail-buy-row"><div className="quantity-control"><button onClick={() => setQuantity(value => Math.max(1,value-1))} aria-label="Diminuir quantidade">−</button><span>{quantity}</span><button onClick={() => setQuantity(value => Math.min(10,value+1))} aria-label="Aumentar quantidade">+</button></div><div className="detail-actions"><button className="button" onClick={addToCart}>COMPRAR</button><button className={`outline-button ${favoriteState.favorites.includes(nft.slug) ? "is-favorite" : ""}`} disabled={favoriteState.loading} onClick={() => user ? favoriteState.toggle(nft.slug) : setLoginOpen(true)}><Heart size={15} fill={favoriteState.favorites.includes(nft.slug) ? "currentColor" : "none"}/> {favoriteState.favorites.includes(nft.slug) ? "Favoritado" : "Favoritar"}</button></div></div>
        {added && <p className="detail-added" role="status"><Check size={14}/> {quantity} unidade(s) de {nft.name} adicionada(s) ao carrinho.</p>}
        <dl className="detail-identifiers"><div><dt>ID do token:</dt><dd>{content.token}</dd></div><div><dt>Coleção:</dt><dd>{content.collection}</dd></div><div><dt>Atributos:</dt><dd>{content.attributes.join(", ")}</dd></div></dl><div className="detail-share">
          <strong>Compartilhar este NFT:</strong>
          <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noopener noreferrer" aria-label="Compartilhar no LinkedIn" title="Compartilhar no LinkedIn"><Linkedin size={14} /></a>
          <a href={`mailto:?subject=${encodeURIComponent(`Confira ${nft.name} na KURIO`)}&body=${encodeURIComponent(`Veja este NFT: ${window.location.href}`)}`} aria-label="Compartilhar por e-mail" title="Compartilhar por e-mail"><Mail size={14} /></a>
          <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Confira ${nft.name} na KURIO`)}&url=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noopener noreferrer" aria-label="Compartilhar no X" title="Compartilhar no X"><Twitter size={14} /></a>
        </div>
      </div>
    </section>
    <section className="detail-information"><div className="detail-tabs" role="tablist"><button role="tab" aria-selected={activeTab === "details"} className={activeTab === "details" ? "active" : ""} onClick={() => setActiveTab("details")}>Detalhes do NFT</button><button role="tab" aria-selected={activeTab === "reviews"} className={activeTab === "reviews" ? "active" : ""} onClick={() => setActiveTab("reviews")}>Avaliações de colecionadores ({content.reviews})</button></div>
      {activeTab === "details" ? <div className="detail-copy"><p>{nft.name} é uma obra digital {content.edition} da coleção {content.collection}. Cada atributo fica armazenado nos metadados do token e verificado na rede {content.network}. A obra explora identidade, movimento e luz em um mundo digital sem fronteiras.</p><p>A propriedade inclui a arte em alta resolução, lançamentos exclusivos para colecionadores e um registro permanente de procedência. A coleção mantém características próprias para cada edição.</p><h3>Rede:</h3><p>Cunhado na {content.network} com procedência imutável e metadados armazenados no IPFS.</p><h3>Contrato:</h3><p>{content.royalty}, pagos automaticamente pelos mercados compatíveis.</p><h3>Direitos autorais:</h3><p>Direitos autorais do criador. {content.royalty}.</p><h3>Contrato inteligente:</h3><p>{content.contract} · Contrato inteligente demonstrativo ERC-721. Endereço ilustrativo para o protótipo; não representa um contrato implantado.</p></div> : <div className="review-panel"><div className="review-score"><strong>{content.rating.toFixed(1)}</strong><span>★★★★★</span><small>{content.reviews} avaliações verificadas</small></div><article><strong>Excelente peça da coleção</strong><p>Arte muito bem finalizada e informações de procedência claras.</p><small>Comprador verificado · há 3 dias</small></article><article><strong>Ótima experiência</strong><p>O NFT corresponde à descrição e os atributos são interessantes.</p><small>Colecionador · há 1 semana</small></article></div>}
    </section>
    <section className="detail-related"><div className="related-heading"><h2>Mais desta coleção</h2><div><button aria-label="Itens anteriores"><ChevronLeft size={16}/></button><button aria-label="Próximos itens"><ChevronRight size={16}/></button></div></div><div className="related-grid">{related.map(item => <Link key={item.slug} to="/nft/$slug" params={{slug:item.slug}} className="related-card"><img src={item.image} alt={item.name}/><strong>{item.name}</strong><b>{new Decimal(item.price).toFixed(2)} ETH</b></Link>)}</div><div className="related-dots"><span/><span className="active"/><span/></div></section>
    <div className="detail-footer-spacer"><Link to="/" className="back-market"><ArrowLeft size={14}/> Voltar ao mercado</Link></div>
    <Footer onOpenLogin={() => setLoginOpen(true)}/>
  </div>
  {loginOpen && <LoginDialog onClose={() => setLoginOpen(false)}/>}
  {zoomOpen && <div ref={zoomDialogRef} className="detail-zoom" role="dialog" aria-modal="true" aria-label="Imagem ampliada" tabIndex={-1} onClick={() => setZoomOpen(false)}><button aria-label="Fechar zoom">×</button><img src={images[activeImage]} alt={nft.name}/></div>}
  </main>;
}
