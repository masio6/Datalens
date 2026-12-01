export type OrderStatus = 'NEW' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export type OrderSortField = 'createdAt' | 'totalAmount' | 'orderNumber';

export interface OrderQuery {
  page?: number;
  size?: number;
  sortBy?: OrderSortField;
  direction?: 'asc' | 'desc';
  status?: OrderStatus;
  search?: string;
}
