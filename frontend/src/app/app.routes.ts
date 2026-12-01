import { Routes } from '@angular/router';

import { Dashboard } from './features/dashboard/dashboard';
import { OrderList } from './features/orders/components/order-list/order-list';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },
  {
    path: 'dashboard',
    component: Dashboard,
  },
  {
    path: 'orders',
    component: OrderList,
  },
];
