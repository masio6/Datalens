export type OrderStatus = 'NEW' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: 'Nowe',
  PROCESSING: 'W realizacji',
  SHIPPED: 'Wysłane',
  DELIVERED: 'Dostarczone',
  CANCELLED: 'Anulowane',
};

export interface Order {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  productSummary: string;
  status: OrderStatus;
  totalAmount: number;
  currency: string;
  itemsCount: number;
  createdAt: string;
}
