export type Nft = {
  id: number;
  slug: string;
  name: string;
  creator: string;
  price: string;
  category: string;
  network: "Ethereum" | "Polygon" | "Solana";
  art: string;
  image: string;
  badge?: string;
  cartOnly?: boolean;
  /** Estado de disponibilidade recebido por eventos em tempo real. */
  available?: boolean;
  /** Versão monotônica usada para descartar eventos antigos ou duplicados. */
  version?: number;
};

// Os nove anúncios abaixo seguem a primeira página do catálogo do Figma, na ordem visual.
export const nfts: Nft[] = [
  { id: 1, slug: "emerald-ape-042", name: "Emerald Ape #042", creator: "KURIO Studio", price: "1.19", category: "Arte digital", network: "Ethereum", art: "ape-emerald", image: "/images/ape-emerald-card.webp" },
  { id: 2, slug: "sage-nomad-001", name: "Sage Nomad #001", creator: "Sage Nomads", price: "1.69", category: "Colecionáveis", network: "Polygon", art: "ape-purple", image: "/images/ape-sage-card.webp" },
  { id: 3, slug: "neon-vessel-552", name: "Neon Vessel #552", creator: "Neon Lab", price: "1.99", category: "Arte 3D", network: "Ethereum", art: "ape-dark", image: "/images/ape-dark-card.webp" },
  { id: 4, slug: "cosmic-bloom-018", name: "Cosmic Bloom #018", creator: "Cosmic Garden", price: "1.29", category: "Arte digital", network: "Solana", art: "ape-purple", image: "/images/ape-sage-card.webp" },
  { id: 5, slug: "violet-seed-214", name: "Violet Seed #214", creator: "Violet Works", price: "1.59", category: "Generativa", network: "Polygon", art: "ape-purple", image: "/images/ape-sage-card.webp" },
  { id: 6, slug: "every-dawn-083", name: "Every Dawn #083", creator: "Dawn Collective", price: "1.79", category: "Fotografia", network: "Ethereum", art: "ape-dark", image: "/images/ape-dark-card.webp" },
  { id: 7, slug: "golden-hour-207", name: "Golden Hour #207", creator: "Golden Hour", price: "0.99", category: "Arte 3D", network: "Solana", art: "ape-gold", image: "/images/ape-gold.webp", badge: "RARO" },
  { id: 8, slug: "golden-signal-160", name: "Golden Signal #160", creator: "Golden Hour", price: "1.39", category: "Música", network: "Ethereum", art: "ape-gold", image: "/images/ape-gold.webp" },
  { id: 9, slug: "golden-drift-310", name: "Golden Drift #310", creator: "Golden Hour", price: "1.89", category: "Colecionáveis", network: "Polygon", art: "ape-gold", image: "/images/ape-gold.webp" },
  // Itens auxiliares presentes na composição de referência do carrinho.
  { id: 10, slug: "violet-nomad-314", name: "Violet Nomad #314", creator: "Sage Nomads", price: "1.39", category: "Colecionáveis", network: "Polygon", art: "ape-purple", image: "/images/ape-sage-card.webp", cartOnly: true },
  { id: 11, slug: "ivory-baron-088", name: "Ivory Baron #088", creator: "Ivory Studio", price: "1.79", category: "Arte digital", network: "Ethereum", art: "ape-dark", image: "/images/ape-dark-card.webp", cartOnly: true },
];

