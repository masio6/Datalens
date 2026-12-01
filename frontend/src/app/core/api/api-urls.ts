export const API_URLS = {
  orders: '/api/orders',
  orderStats: '/api/orders/stats',
  orderById: (id: number) => `/api/orders/${id}`,
} as const;
