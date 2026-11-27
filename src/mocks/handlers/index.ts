import { delay, http, HttpResponse } from "msw";
import Decimal from "decimal.js";
import { nfts } from "@/features/marketplace/data/nfts";
import { getMockNft, getMockNfts, publishNftUpdated, publishOrderUpdated, realtimeHandler } from "./realtime";
import type { CartEntry, CartResponse, CouponRequest } from "@/features/marketplace/types/contracts";

const CART_KEY = "kurio-cart";
const readCart = (): CartEntry[] => {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (raw === null) return [];
    const parsed = JSON.parse(raw) as CartEntry[];
    return Array.isArray(parsed) ? parsed.filter((entry) => nfts.some((nft) => nft.slug === entry.slug) && Number.isInteger(entry.quantity) && entry.quantity > 0) : [];
  } catch { return []; }
};
const writeCart = (items: CartEntry[]): CartResponse => {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  localStorage.setItem("kurio-cart-count", String(items.reduce((sum, item) => sum + item.quantity, 0)));
  return { items, updatedAt: new Date().toISOString() };
};
const scenario = (request: Request) => new URL(request.url).searchParams.get("scenario") ?? localStorage.getItem("kurio-mock-scenario");

type MockAccount = { id: string; name: string; email: string; passwordHash: string; passwordSalt: string; avatarUrl?: string };
const ACCOUNTS_KEY = "kurio-mock-accounts";
const SESSION_KEY = "kurio-auth-token";
const SESSION_USER_KEY = "kurio-auth-user-id";
const DEMO_SALT = "6b7572696f2d64656d6f2d6163636f756e742d7631";
const DEMO_PASSWORD_HASH = "C/Sr63d1GNjyjp2g+Cwyf4/rOC4u/f5+3YOnV/evm5I=";
const demoAccounts: MockAccount[] = [
  { id: "user-demo-1", name: "Colecionador Kurio", email: "demo@kurio.com", passwordSalt: DEMO_SALT, passwordHash: DEMO_PASSWORD_HASH },
];
const readAccounts = (): MockAccount[] => {
  try {
    const saved = localStorage.getItem(ACCOUNTS_KEY);
    if (!saved) return demoAccounts;
    const parsed = JSON.parse(saved) as unknown;
    if (!Array.isArray(parsed)) return demoAccounts;
    // Discard legacy mock records that stored plaintext passwords and rewrite
    // the local fixture so old plaintext values are not retained.
    const safeAccounts = parsed.filter((item): item is MockAccount => Boolean(item && typeof item.id === "string" && typeof item.name === "string" && typeof item.email === "string" && typeof item.passwordHash === "string" && typeof item.passwordSalt === "string"));
    if (!safeAccounts.some(account => account.id === "user-demo-1")) safeAccounts.unshift(demoAccounts[0]);
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(safeAccounts));
    return safeAccounts;
  } catch { return demoAccounts; }
};
const readToken = () => localStorage.getItem(SESSION_KEY);
const publicUser = ({ id, name, email, avatarUrl }: MockAccount) => ({ id, name, email, ...(avatarUrl ? { avatarUrl } : {}) });
const currentAccount = (): MockAccount | null => {
  if (localStorage.getItem("kurio-mock-scenario") === "session-expired") {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_USER_KEY);
    localStorage.removeItem("kurio-mock-scenario");
    return null;
  }
  if (!readToken()) return null;
  const userId = localStorage.getItem(SESSION_USER_KEY);
  return userId ? readAccounts().find(user => user.id === userId) ?? null : null;
};
const bytesToBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const hexToBytes = (hex: string) => Uint8Array.from(hex.match(/.{1,2}/g) ?? [], byte => Number.parseInt(byte, 16));
const hashPassword = async (password: string, saltHex: string) => {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: hexToBytes(saltHex), iterations: 120_000 }, key, 256);
  return bytesToBase64(new Uint8Array(bits));
};
const createSession = (account: MockAccount) => {
  const token = crypto.randomUUID();
  localStorage.setItem(SESSION_KEY, token);
  localStorage.setItem(SESSION_USER_KEY, account.id);
  return token;
};
const accountKey = (account: MockAccount, section: string) => `kurio-account:${account.id}:${section}`;
const readAccountJson = <T,>(account: MockAccount, section: string, fallback: T): T => {
  try { const raw = localStorage.getItem(accountKey(account, section)); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
};
const requireAccount = () => currentAccount();
const readAccountCart = (account: MockAccount): CartEntry[] => readAccountJson<CartEntry[]>(account, "cart", []);
const writeAccountCart = (account: MockAccount, items: CartEntry[]): CartResponse => {
  localStorage.setItem(accountKey(account, "cart"), JSON.stringify(items));
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  localStorage.setItem("kurio-cart-count", String(items.reduce((sum, item) => sum + item.quantity, 0)));
  return { items, updatedAt: new Date().toISOString() };
};
type MockWallet = { id: string; label: string; address: string; network: "Ethereum" | "Polygon" | "Solana"; isDefault: boolean };
const defaultWallets: MockWallet[] = [
  { id: "wallet-demo-eth", label: "Minha MetaMask", address: "0x71C7...9A42", network: "Ethereum", isDefault: true },
];
const authError = (message: string, code: string, status: number) =>
  HttpResponse.json({ code, message }, { status });

type MockOrder = {
  id: string; items: Array<{slug:string;quantity:number;unitPrice:string}>; subtotal:string;
  discount:string; networkFee:string; total:string; wallet:string; profile:Record<string,string>;
  createdAt:string; paymentStatus:"pending"|"paid"|"failed"; version:number; failureReason?:string;
};
const saveOrders = (account: MockAccount, orders: MockOrder[]) => {
  localStorage.setItem(accountKey(account, "orders"), JSON.stringify(orders));
};



export const handlers = [
  // Test/development control plane: the HTTP handler acts as the mock server
  // and emits the event through the active MSW Socket.IO connection.
  http.post("/__mock/realtime/nft", async ({ request }) => {
    const body = await request.json() as { slug?: string; version?: number; price?: string; available?: boolean };
    if (typeof body.slug !== "string") return authError("NFT inválido.", "VALIDATION_ERROR", 422);
    const event = publishNftUpdated(body as { slug: string; version?: number; price?: string; available?: boolean });
    if (!event) return authError("Evento inválido ou versão antiga.", "INVALID_EVENT", 409);
    return HttpResponse.json({ event });
  }),
  http.post("/__mock/realtime/order", async ({ request }) => {
    const body = await request.json() as { orderId?: string; userId?: string; version?: number; status?: "pending" | "paid" | "failed"; failureReason?: string };
    if (typeof body.orderId !== "string" || (body.status !== "pending" && body.status !== "paid" && body.status !== "failed")) {
      return authError("Evento de pedido inválido.", "VALIDATION_ERROR", 422);
    }
    const event = publishOrderUpdated({ ...body, orderId: body.orderId, status: body.status });
    if (!event) return HttpResponse.json({ code: "INVALID_EVENT", message: "Versão duplicada ou antiga." }, { status: 409 });
    return HttpResponse.json({ event });
  }),
  http.post("/__mock/orders/:id/settle", async ({ params, request }) => {
    const account = currentAccount();
    if (!account) return authError("Entre para atualizar um pedido.", "UNAUTHENTICATED", 401);
    const body = await request.json() as { status?: "paid" | "failed"; failureReason?: string };
    if (body.status !== "paid" && body.status !== "failed") {
      return authError("Status final inválido.", "VALIDATION_ERROR", 422);
    }
    const orders = readAccountJson<MockOrder[]>(account, "orders", []);
    const order = orders.find((item) => item.id === params.id);
    if (!order) return authError("Pedido não encontrado nesta conta.", "NOT_FOUND", 404);
    if (order.paymentStatus !== "pending") {
      return authError("Somente pedidos pendentes podem receber uma confirmação.", "ORDER_NOT_PENDING", 409);
    }
    const updated: MockOrder = {
      ...order,
      version: order.version + 1,
      paymentStatus: body.status,
      ...(body.status === "failed" ? { failureReason: body.failureReason ?? "Pagamento recusado pela simulação." } : { failureReason: undefined }),
    };
    saveOrders(account, orders.map((item) => item.id === order.id ? updated : item));
    const event = publishOrderUpdated({ orderId: order.id, userId: account.id, version: updated.version, status: body.status, ...(updated.failureReason ? { failureReason: updated.failureReason } : {}) });
    if (!event) return HttpResponse.json({ code: "INVALID_EVENT", message: "Versão duplicada ou antiga." }, { status: 409 });
    return HttpResponse.json({ event, order: updated });
  }),
  realtimeHandler,
  http.get("/api/auth/session", async () => {
    await delay(80);
    const token = readToken();
    if (!token) return authError("Sessão não encontrada.", "UNAUTHENTICATED", 401);
    if (localStorage.getItem("kurio-mock-scenario") === "session-expired") {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_USER_KEY);
      localStorage.removeItem("kurio-mock-scenario");
      return authError("Sua sessão expirou. Entre novamente.", "SESSION_EXPIRED", 401);
    }
    const account = currentAccount();
    if (!account) return authError("Sua sessão expirou. Entre novamente.", "SESSION_EXPIRED", 401);
    return HttpResponse.json({ user: publicUser(account) });
  }),
  http.post("/api/auth/login", async ({ request }) => {
    await delay(120);
    const body = await request.json() as { email?: string; password?: string };
    const account = readAccounts().find(user => user.email.toLowerCase() === body.email?.trim().toLowerCase());
    if (!account || typeof body.password !== "string" || await hashPassword(body.password, account.passwordSalt) !== account.passwordHash) {
      return authError("E-mail ou senha inválidos.", "INVALID_CREDENTIALS", 401);
    }
    const token = createSession(account);
    return HttpResponse.json({ user: publicUser(account), token });
  }),
  http.post("/api/auth/register", async ({ request }) => {
    await delay(120);
    const body = await request.json() as { name?: string; email?: string; password?: string };
    const name = body.name?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
      return authError("Informe nome, e-mail válido e senha com pelo menos 8 caracteres.", "VALIDATION_ERROR", 422);
    }
    const accounts = readAccounts();
    if (accounts.some(user => user.email === email)) return authError("Este e-mail já está cadastrado.", "EMAIL_IN_USE", 409);
    const passwordSalt = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");
    const account: MockAccount = { id: `user-${crypto.randomUUID()}`, name, email, passwordSalt, passwordHash: await hashPassword(password, passwordSalt) };
    accounts.push(account);
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    const token = createSession(account);
    return HttpResponse.json({ user: publicUser(account), token }, { status: 201 });
  }),
  http.post("/api/auth/logout", async () => {
    await delay(50);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_USER_KEY);
    return new HttpResponse(null, { status: 204 });
  }),
  http.get("/api/account/favorites", async () => {
    const account = requireAccount();
    if (!account) return authError("Entre para acessar seus favoritos.", "UNAUTHENTICATED", 401);
    return HttpResponse.json({ slugs: readAccountJson<string[]>(account, "favorites", []) });
  }),
  http.put("/api/account/favorites", async ({ request }) => {
    const account = requireAccount();
    if (!account) return authError("Entre para salvar favoritos.", "UNAUTHENTICATED", 401);
    const body = await request.json() as { slugs?: unknown };
    if (!Array.isArray(body.slugs) || body.slugs.some(slug => typeof slug !== "string" || !nfts.some(nft => nft.slug === slug && !nft.cartOnly))) return authError("Lista de favoritos inválida.", "VALIDATION_ERROR", 422);
    const slugs = [...new Set(body.slugs as string[])];
    localStorage.setItem(accountKey(account, "favorites"), JSON.stringify(slugs));
    return HttpResponse.json({ slugs });
  }),
  http.patch("/api/account/profile", async ({ request }) => {
    const account = requireAccount();
    if (!account) return authError("Entre para editar seu perfil.", "UNAUTHENTICATED", 401);
    const body = await request.json() as { name?: string; avatarUrl?: string };
    const name = body.name?.trim() ?? "";
    if (name.length < 2 || name.length > 60) return authError("O nome deve ter entre 2 e 60 caracteres.", "VALIDATION_ERROR", 422);
    if (body.avatarUrl !== undefined && body.avatarUrl !== "" && (!/^data:image\/(png|jpeg|webp|gif);base64,/.test(body.avatarUrl) || body.avatarUrl.length > 1_400_000)) return authError("Imagem inválida ou maior que 1 MB.", "VALIDATION_ERROR", 422);
    const accounts = readAccounts();
    const index = accounts.findIndex(user => user.id === account.id);
    if (index < 0) return authError("Conta não encontrada.", "NOT_FOUND", 404);
    accounts[index] = { ...accounts[index], name, ...(body.avatarUrl !== undefined ? { avatarUrl: body.avatarUrl || undefined } : {}) };
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    return HttpResponse.json({ user: publicUser(accounts[index]) });
  }),
  http.patch("/api/account/password", async ({ request }) => {
    const account = requireAccount();
    if (!account) return authError("Entre para alterar sua senha.", "UNAUTHENTICATED", 401);
    const body = await request.json() as { currentPassword?: string; newPassword?: string };
    if (typeof body.currentPassword !== "string" || typeof body.newPassword !== "string" || body.newPassword.length < 8 || body.newPassword.length > 128) return authError("A nova senha deve ter entre 8 e 128 caracteres.", "VALIDATION_ERROR", 422);
    if (await hashPassword(body.currentPassword, account.passwordSalt) !== account.passwordHash) return authError("A senha atual está incorreta.", "INVALID_PASSWORD", 400);
    const accounts = readAccounts();
    const index = accounts.findIndex(user => user.id === account.id);
    if (index < 0) return authError("Conta não encontrada.", "NOT_FOUND", 404);
    const passwordSalt = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");
    accounts[index] = { ...accounts[index], passwordSalt, passwordHash: await hashPassword(body.newPassword, passwordSalt) };
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    return HttpResponse.json({ updated: true });
  }),
  http.get("/api/account/wallets", async () => {
    const account = requireAccount();
    if (!account) return authError("Entre para acessar suas carteiras.", "UNAUTHENTICATED", 401);
    return HttpResponse.json({ wallets: readAccountJson<MockWallet[]>(account, "wallets", defaultWallets) });
  }),
  http.post("/api/account/wallets", async ({ request }) => {
    const account = requireAccount();
    if (!account) return authError("Entre para cadastrar carteiras.", "UNAUTHENTICATED", 401);
    const body = await request.json() as { label?: string; address?: string; network?: MockWallet["network"] };
    const label = body.label?.trim() ?? "";
    const address = body.address?.trim() ?? "";
    const network = body.network;
    if (label.length < 2 || address.length < 8 || !["Ethereum", "Polygon", "Solana"].includes(network ?? "")) return authError("Informe nome, endereço e rede válidos.", "VALIDATION_ERROR", 422);
    const wallets = readAccountJson<MockWallet[]>(account, "wallets", defaultWallets);
    if (wallets.some(wallet => wallet.address.toLowerCase() === address.toLowerCase())) return authError("Esta carteira já está cadastrada.", "WALLET_EXISTS", 409);
    const next = [...wallets, { id: `wallet-${crypto.randomUUID()}`, label, address, network: network!, isDefault: wallets.length === 0 }];
    localStorage.setItem(accountKey(account, "wallets"), JSON.stringify(next));
    return HttpResponse.json({ wallets: next }, { status: 201 });
  }),
  http.put("/api/account/wallets/:id", async ({ params, request }) => {
    const account = requireAccount();
    if (!account) return authError("Entre para editar carteiras.", "UNAUTHENTICATED", 401);
    const body = await request.json() as { label?: string; address?: string; network?: MockWallet["network"] };
    const label = body.label?.trim() ?? "";
    const address = body.address?.trim() ?? "";
    const network = body.network;
    if (label.length < 2 || label.length > 50 || address.length < 8 || address.length > 128 || !["Ethereum", "Polygon", "Solana"].includes(network ?? "")) return authError("Confira o nome, endereço e rede da carteira.", "VALIDATION_ERROR", 422);
    const wallets = readAccountJson<MockWallet[]>(account, "wallets", defaultWallets);
    if (!wallets.some(wallet => wallet.id === params.id)) return authError("Carteira não encontrada.", "NOT_FOUND", 404);
    if (wallets.some(wallet => wallet.id !== params.id && wallet.address.toLowerCase() === address.toLowerCase())) return authError("Esta carteira já está cadastrada.", "WALLET_EXISTS", 409);
    const next = wallets.map(wallet => wallet.id === params.id ? { ...wallet, label, address, network } : wallet);
    localStorage.setItem(accountKey(account, "wallets"), JSON.stringify(next));
    return HttpResponse.json({ wallets: next });
  }),
  http.delete("/api/account/wallets/:id", async ({ params }) => {
    const account = requireAccount();
    if (!account) return authError("Entre para gerenciar carteiras.", "UNAUTHENTICATED", 401);
    const wallets = readAccountJson<MockWallet[]>(account, "wallets", defaultWallets);
    const target = wallets.find(wallet => wallet.id === params.id);
    if (!target) return authError("Carteira não encontrada.", "NOT_FOUND", 404);
    const next = wallets.filter(wallet => wallet.id !== params.id);
    if (target.isDefault && next.length) next[0] = { ...next[0], isDefault: true };
    localStorage.setItem(accountKey(account, "wallets"), JSON.stringify(next));
    return HttpResponse.json({ wallets: next });
  }),
  http.patch("/api/account/wallets/:id/default", async ({ params }) => {
    const account = requireAccount();
    if (!account) return authError("Entre para gerenciar carteiras.", "UNAUTHENTICATED", 401);
    const wallets = readAccountJson<MockWallet[]>(account, "wallets", defaultWallets);
    if (!wallets.some(wallet => wallet.id === params.id)) return authError("Carteira não encontrada.", "NOT_FOUND", 404);
    const next = wallets.map(wallet => ({ ...wallet, isDefault: wallet.id === params.id }));
    localStorage.setItem(accountKey(account, "wallets"), JSON.stringify(next));
    return HttpResponse.json({ wallets: next });
  }),


  http.post("/api/orders", async ({ request }) => {
    await delay(350);
    const account = currentAccount();
    if (!account) return authError("Entre na sua conta para finalizar a compra.", "UNAUTHENTICATED", 401);
    const body = await request.json() as Partial<MockOrder> & { couponCode?: string };
    const key = request.headers.get("Idempotency-Key");
    if (!key || key.length < 8 || key.length > 128) {
      return authError("Chave de idempotência ausente ou inválida.", "VALIDATION_ERROR", 400);
    }
    const idempotencyStorageKey = accountKey(account, `idempotency:${key}`);
    const fingerprint = JSON.stringify(body);
    const previousAttempt = localStorage.getItem(idempotencyStorageKey);
    if (previousAttempt) {
      const saved = JSON.parse(previousAttempt) as { fingerprint: string; order: MockOrder };
      if (saved.fingerprint !== fingerprint) {
        return authError("A chave de idempotência já foi utilizada com outro conteúdo.", "IDEMPOTENCY_CONFLICT", 409);
      }
      return HttpResponse.json(saved.order, { status: 200 });
    }
    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.some(item =>
      !item || !nfts.some(nft => nft.slug === item.slug) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99
    ) || !body.profile || typeof body.profile !== "object" || !body.wallet || !body.total) {
      return authError("Confira os dados do pedido antes de continuar.", "VALIDATION_ERROR", 422);
    }

    const currentItems = body.items as MockOrder["items"];
    for (const item of currentItems) {
      const nft = getMockNft(item.slug);
      if (!nft || nft.available === false) {
        return authError("Uma edição ficou indisponível. Atualize o carrinho.", "OUT_OF_STOCK", 409);
      }
      if (item.unitPrice !== nft.price) {
        return authError("O preço de um NFT mudou. Revise o novo total antes de confirmar.", "PRICE_CHANGED", 409);
      }
    }

    const subtotal = currentItems.reduce(
      (sum, item) => sum.plus(new Decimal(item.unitPrice).mul(item.quantity)),
      new Decimal(0),
    );
    const couponRates: Record<string, number> = { KURIO10: 10, LANCAMENTO5: 5 };
    const couponCode = body.couponCode?.trim().toUpperCase();
    const couponRate = couponCode ? couponRates[couponCode] : 0;
    if (couponCode && !couponRate) {
      return authError("Cupom inválido ou expirado.", "COUPON_INVALID", 422);
    }
    const discount = subtotal.mul(couponRate).div(100);
    const networkFee = currentItems.length ? new Decimal("0.016") : new Decimal(0);
    const total = Decimal.max(0, subtotal.minus(discount)).plus(networkFee);
    try {
      if (!new Decimal(String(body.subtotal)).eq(subtotal)
        || !new Decimal(String(body.discount)).eq(discount)
        || !new Decimal(String(body.networkFee)).eq(networkFee)
        || !new Decimal(String(body.total)).eq(total)) {
        return authError("A cotação mudou. Revise os valores antes de confirmar.", "QUOTE_CHANGED", 409);
      }
    } catch {
      return authError("Valores do pedido inválidos.", "VALIDATION_ERROR", 422);
    }

    const scenario = localStorage.getItem("kurio-mock-scenario");
    const failed = scenario === "payment-failed";
    const pending = scenario === "payment-pending";
    if (scenario === "payment-pending" || scenario === "payment-failed") localStorage.removeItem("kurio-mock-scenario");
    const order: MockOrder = {
      id: `KUR-${new Date().getFullYear()}-${crypto.randomUUID().slice(0,8).toUpperCase()}`,
      items: currentItems, subtotal: subtotal.toString(), discount: discount.toString(),
      networkFee: networkFee.toString(), total: total.toString(), wallet: String(body.wallet),
      profile: body.profile as Record<string,string>, createdAt: new Date().toISOString(),
      paymentStatus: pending ? "pending" : failed ? "failed" : "paid",
      version: 1,
      ...(failed ? {failureReason:"Pagamento recusado pela simulação."} : {}),
    };
    const orders = readAccountJson<MockOrder[]>(account, "orders", []);
    saveOrders(account, [order, ...orders]);
    localStorage.setItem(idempotencyStorageKey, JSON.stringify({ fingerprint, order }));
    if (localStorage.getItem("kurio-mock-scenario") === "timeout-after-order") {
      localStorage.removeItem("kurio-mock-scenario");
      return authError("A resposta expirou após registrar o pedido. Reenvie a mesma tentativa para recuperar o resultado.", "REQUEST_TIMEOUT", 504);
    }
    return HttpResponse.json(order, { status: 201 });
  }),
  http.get("/api/orders", async () => {
    const account = currentAccount();
    if (!account) return authError("Entre na sua conta para acessar seus pedidos.", "UNAUTHENTICATED", 401);
    return HttpResponse.json({ orders: readAccountJson<MockOrder[]>(account, "orders", []) });
  }),
  http.get("/api/orders/:id", async ({ params }) => {
    const account = currentAccount();
    if (!account) return authError("Entre na sua conta para acessar seus pedidos.", "UNAUTHENTICATED", 401);
    const orders = readAccountJson<MockOrder[]>(account, "orders", []);
    const order = orders.find(item => item.id === params.id);
    if (!order) return authError("Pedido não encontrado.", "NOT_FOUND", 404);
    return HttpResponse.json(order);
  }),

  http.get("*/api/nfts", async ({ request }) => {
    await delay(scenario(request) === "slow" ? 1_200 : 180);
    if (scenario(request) === "unavailable") return HttpResponse.json({ code: "NETWORK_ERROR", message: "Serviço temporariamente indisponível." }, { status: 503 });
    const url = new URL(request.url);
    const search = (url.searchParams.get("search") ?? "").toLocaleLowerCase("pt-BR");
    const category = url.searchParams.get("category");
    const networks = url.searchParams.getAll("networks[]").concat(url.searchParams.getAll("networks"));
    const min = new Decimal(url.searchParams.get("minPrice") ?? "0");
    const max = new Decimal(url.searchParams.get("maxPrice") ?? "999999");
    const sort = url.searchParams.get("sort") ?? "recent";
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
    const pageSize = Math.max(1, Math.min(50, Number(url.searchParams.get("pageSize") ?? 50)));
    let result = getMockNfts().filter((nft) => !nft.cartOnly
      && (!search || `${nft.name} ${nft.creator} ${nft.category}`.toLocaleLowerCase("pt-BR").includes(search))
      && (!category || category === "Todas" || nft.category === category)
      && (!networks.length || networks.includes(nft.network))
      && new Decimal(nft.price).gte(min) && new Decimal(nft.price).lte(max));
    if (sort === "price-low") result = [...result].sort((a, b) => new Decimal(a.price).cmp(b.price));
    if (sort === "price-high" || sort === "trending") result = [...result].sort((a, b) => new Decimal(b.price).cmp(a.price));
    // A ordem da seed já corresponde à curadoria/listagem inicial do Figma.
    // Mantê-la evita inverter os nove NFTs da primeira página a cada consulta.
    return HttpResponse.json({ items: result.slice((page - 1) * pageSize, page * pageSize), total: result.length, page, pageSize });
  }),
  http.get("/api/nfts/:slug", async ({ params, request }) => {
    await delay(120);
    const nft = getMockNft(String(params.slug));
    if (!nft) return HttpResponse.json({ code: "NOT_FOUND", message: "NFT não encontrado." }, { status: 404 });
    if (scenario(request) === "sold-out") return HttpResponse.json({ code: "OUT_OF_STOCK", message: "Esta edição está esgotada." }, { status: 409 });
    return HttpResponse.json(nft);
  }),
  http.get("/api/cart", async () => {
    await delay(100);
    const account = currentAccount();
    return HttpResponse.json(account ? { items: readAccountCart(account), updatedAt: new Date().toISOString() } : { items: readCart(), updatedAt: new Date().toISOString() });
  }),
  http.put("/api/cart", async ({ request }) => {
    const body = await request.json() as { items?: CartEntry[] };
    if (!Array.isArray(body.items) || body.items.some((item) => !nfts.some((nft) => nft.slug === item.slug) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99)) {
      return HttpResponse.json({ code: "VALIDATION_ERROR", message: "Confira os itens e quantidades do carrinho." }, { status: 422 });
    }
    const account = currentAccount();
    return HttpResponse.json(account ? writeAccountCart(account, body.items) : writeCart(body.items));
  }),
  http.post("/api/coupons/validate", async ({ request }) => {
    const body = await request.json() as CouponRequest;
    const code = body.code.trim().toUpperCase();
    const rates: Record<string, number> = { KURIO10: 10, LANCAMENTO5: 5 };
    const rate = rates[code];
    if (!rate) return HttpResponse.json({ code: "COUPON_INVALID", message: "Cupom inválido ou expirado." }, { status: 422 });
    const discountEth = new Decimal(body.subtotalEth).mul(rate).div(100).toString();
    return HttpResponse.json({ code, discountPercent: rate, discountEth });
  }),
];
