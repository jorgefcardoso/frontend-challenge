
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ClipboardList, ReceiptText } from "lucide-react";
import Decimal from "decimal.js";
import { getOrder, getOrders } from "@/features/marketplace/api/orders";
import { Footer } from "@/features/marketplace/components/SharedChrome";
import { useAuth } from "@/features/auth/auth-context";
import { nfts } from "@/features/marketplace/data/nfts";

const eth = (value:string) => `${new Decimal(value).toFixed(3)} ETH`;
const date = (value:string) => new Intl.DateTimeFormat("pt-BR",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value));

export function OrdersPage() {
  const { user } = useAuth();
  const query = useQuery({ queryKey:["orders",user?.id ?? "guest"], queryFn:getOrders });
  const orders = query.data ?? [];
  return <main id="main-content" tabIndex={-1} className="kurio-page orders-page"><div className="page-shell">
    <header className="orders-header"><Link className="wordmark" to="/"><img src="/favicon.svg" alt="Kurio" /></Link><Link to="/"><ArrowLeft size={15}/> Voltar ao mercado</Link></header>
    <section className="orders-content">
      <div className="orders-title"><div><span className="eyebrow">SUA CONTA</span><h1>Histórico de pedidos</h1><p>Acompanhe suas compras e consulte os recibos.</p></div><span className="orders-count">{orders.length} {orders.length === 1 ? "pedido" : "pedidos"}</span></div>
      {query.isLoading ? <p role="status">Carregando pedidos...</p> : query.isError ? <p role="alert">Não foi possível carregar seus pedidos. Atualize a página para tentar novamente.</p> : orders.length ? <div className="orders-list">{orders.map(order => <article className="order-card" key={order.id}>
        <div className="order-card-main"><div><small>Pedido</small><strong>{order.id}</strong></div><div><small>Data</small><strong>{date(order.createdAt)}</strong></div><div><small>Total</small><strong>{eth(order.total)}</strong></div><span className={`order-status ${order.paymentStatus}`}>{order.paymentStatus === "paid" ? "Confirmado" : order.paymentStatus === "pending" ? "Em processamento" : "Não aprovado"}</span></div>
        <div className="order-card-bottom"><span>{order.items.reduce((sum,item)=>sum+item.quantity,0)} {order.items.reduce((sum,item)=>sum+item.quantity,0) === 1 ? "NFT" : "NFTs"}</span><Link to="/pedidos/$orderId" params={{orderId:order.id}}>Ver recibo <ArrowRight size={14}/></Link></div>
      </article>)}</div> : <div className="orders-empty"><ClipboardList size={34}/><h2>Você ainda não tem pedidos</h2><p>Quando concluir uma compra, ela aparecerá aqui.</p><Link className="button" to="/">Explorar o mercado</Link></div>}
    </section>
    <Footer onOpenLogin={() => {}}/>
  </div></main>;
}

export function OrderReceiptPage() {
  const params = useParams({ strict: false });
  return <ReceiptContent orderId={String(params.orderId ?? "")}/>;
}

function ReceiptContent({orderId}:{orderId:string}) {
  const { user } = useAuth();
  const query = useQuery({queryKey:["orders",user?.id ?? "guest",orderId],queryFn:()=>getOrder(orderId),enabled:Boolean(orderId)});
  const order=query.data;
  return <main id="main-content" tabIndex={-1} className="kurio-page orders-page"><div className="page-shell">
    <header className="orders-header"><Link className="wordmark" to="/"><img src="/favicon.svg" alt="Kurio" /></Link><Link to="/pedidos"><ArrowLeft size={15}/> Histórico de pedidos</Link></header>
    <section className="receipt-content">
      {query.isLoading ? <p role="status">Carregando recibo...</p> : !order ? <div className="orders-empty"><ClipboardList size={32}/><h1>Pedido não encontrado</h1><p>Não encontramos esse pedido nesta conta.</p><Link className="button" to="/pedidos">Voltar aos pedidos</Link></div> : <>
        <div className="receipt-success"><ReceiptText size={28}/><span>RECIBO DA KURIO</span><h1>{order.paymentStatus === "paid" ? "Compra confirmada" : order.paymentStatus === "pending" ? "Pagamento em processamento" : "Pagamento não aprovado"}</h1><p>{order.paymentStatus === "paid" ? "Seu pedido foi registrado com sucesso." : order.paymentStatus === "pending" ? "Aguardando confirmação do pagamento. Você pode atualizar o status sem criar outro pedido." : order.failureReason}</p></div>
        <div className="receipt-number"><small>NÚMERO DO PEDIDO</small><strong>{order.id}</strong><small>{new Intl.DateTimeFormat("pt-BR",{dateStyle:"full",timeStyle:"short"}).format(new Date(order.createdAt))}</small></div>
        <div className="receipt-items"><h2>Itens do pedido</h2>{order.items.map(item=>{const nft=nfts.find(n=>n.slug===item.slug);return <div key={item.slug}><span>{nft?.name ?? item.slug} <small>× {item.quantity}</small></span><strong>{new Decimal(item.unitPrice).mul(item.quantity).toFixed(2)} ETH</strong></div>})}</div>
        <div className="receipt-breakdown">
          <div><span>Subtotal</span><strong>{eth(order.subtotal)}</strong></div>
          <div><span>Desconto</span><strong>− {eth(order.discount)}</strong></div>
          <div><span>Taxa de rede</span><strong>{eth(order.networkFee)}</strong></div>
          <div className="receipt-total"><span>Total do pedido</span><strong>{eth(order.total)}</strong></div>
          <div><span>Carteira</span><strong>{order.wallet}</strong></div>
        </div>
        <div className="receipt-actions">{order.paymentStatus === "pending" && <button className="button" type="button" onClick={() => void query.refetch()} disabled={query.isFetching}>{query.isFetching ? "Verificando..." : "Atualizar status do pagamento"}</button>}<Link className="button" to="/pedidos">Ver histórico</Link><Link to="/">Continuar explorando</Link></div>
      </>}
    </section>
    <Footer onOpenLogin={() => {}}/>
  </div></main>;
}
