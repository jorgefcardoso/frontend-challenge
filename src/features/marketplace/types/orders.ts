
export type OrderStatus = "pending" | "paid" | "failed";
export type OrderItem = { slug: string; quantity: number; unitPrice: string };
export type Order = {
  id: string;
  items: OrderItem[];
  subtotal: string;
  discount: string;
  networkFee: string;
  total: string;
  wallet: string;
  profile: Record<string, string>;
  createdAt: string;
  paymentStatus: OrderStatus;
  failureReason?: string;
};
export type CreateOrderInput = Omit<Order, "id" | "createdAt" | "paymentStatus" | "failureReason"> & { couponCode?: string };
