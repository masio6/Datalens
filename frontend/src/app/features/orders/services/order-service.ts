import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { OrderPage } from '../models/order-page.model';
import { API_URLS } from '../../../core/api/api-urls';
import { environment } from '../../../../environments/environment.development';
import { Order } from '../order';
import { OrderStats } from '../models/order-stats.model';
import { OrderQuery } from '../models/order.types';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly httpClient = inject(HttpClient);

  getOrders(query: OrderQuery = {}) {
    let params = new HttpParams()
      .set('page', query.page ?? 0)
      .set('size', query.size ?? 10)
      .set('sortBy', query.sortBy ?? 'createdAt')
      .set('direction', query.direction ?? 'desc');

    if (query.status) {
      params = params.set('status', query.status);
    }

    const search = query.search?.trim();

    if (search) {
      params = params.set('search', search);
    }

    return this.httpClient.get<OrderPage>(`${environment.apiUrl}${API_URLS.orders}`, { params });
  }

  getOrderById(id: number) {
    return this.httpClient.get<Order>(`${environment.apiUrl}${API_URLS.orderById(id)}`);
  }

  getOrderStats() {
    return this.httpClient.get<OrderStats>(`${environment.apiUrl}${API_URLS.orderStats}`);
  }
}
