import { Link } from "@tanstack/react-router";
import { Heart, ShoppingCart } from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { useFavorites } from "@/features/account/hooks/useAccountData";
import { nfts } from "@/features/marketplace/data/nfts";
import { useCart } from "@/features/marketplace/hooks/useCart";

export function FavoritesPage() {
  const { user, loading } = useAuth();
  const favorites = useFavorites();
  const cart = useCart();
  if (loading || !user) return <main id="main-content" tabIndex={-1} className="kurio-page"><div className="page-shell auth-profile-loading">{loading ? "Verificando sessão..." : <><h1>Entre para ver seus favoritos</h1><Link className="button" to="/">Voltar ao mercado e entrar</Link></>}</div></main>;
  const items = nfts.filter(nft => favorites.favorites.includes(nft.slug) && !nft.cartOnly);
  return <main id="main-content" tabIndex={-1} className="kurio-page account-page"><div className="page-shell"><header className="site-header"><Link className="wordmark" to="/"><img src="/favicon.svg" alt="Kurio" /></Link><nav className="main-nav"><Link to="/">Início</Link><Link to="/perfil">Meu perfil</Link><Link to="/carrinho">Carrinho</Link></nav><Link className="button button-small" to="/perfil">Minha conta</Link></header><section className="favorites-panel"><p className="eyebrow">SUA COLEÇÃO</p><h1>Meus favoritos</h1><p>Obras que você salvou para encontrar novamente.</p>{favorites.loading ? <p role="status">Carregando favoritos...</p> : items.length ? <div className="favorites-grid">{items.map(nft => <article className="favorite-card" key={nft.slug}><Link to="/nft/$slug" params={{ slug: nft.slug }}><img src={nft.image} alt={nft.name}/><strong>{nft.name}</strong><span>{nft.creator}</span><b>{nft.price} ETH</b></Link><div><button className="outline-button" onClick={() => cart.addItem(nft.slug)}><ShoppingCart size={14}/> Adicionar ao carrinho</button><button className="wallet-remove" onClick={() => favorites.toggle(nft.slug)}><Heart size={14} fill="currentColor"/> Remover</button></div></article>)}</div> : <div className="favorites-empty"><Heart size={30}/><h2>Sua lista está vazia</h2><p>Explore o mercado e toque no coração para salvar NFTs.</p><Link className="button" to="/">Explorar NFTs</Link></div>}</section></div></main>;
}
