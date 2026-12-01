import type { OrderStatus } from './order.model';

export interface OrderStats {
  totalOrders: number;
  totalValue: number;
  countsByStatus: Record<OrderStatus, number>;
}
