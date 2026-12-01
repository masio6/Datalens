import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { OrderService } from './order-service';
import { API_URLS } from '../../../core/api/api-urls';
import { environment } from '../../../../environments/environment.development';

import type { OrderQuery } from '../models/order.types';
import type { Order } from '../order';
import type { OrderStats } from '../models/order-stats.model';

describe('OrderService', () => {
  let service: OrderService;
  let httpMock: HttpTestingController;

  const ordersUrl = `${environment.apiUrl}${API_URLS.orders}`;

  const emptyOrderPage = {
    content: [],
    totalElements: 0,
    totalPages: 0,
    size: 10,
    number: 0,
    first: true,
    last: true,
  };

  const mockOrder: Order = {
    id: 1,
    orderNumber: 'ORD-2026-001',
    customerName: 'Anna Kowalska',
    customerEmail: 'anna@example.com',
    productSummary: 'Laptop',
    status: 'NEW',
    totalAmount: 2999,
    currency: 'PLN',
    itemsCount: 1,
    createdAt: '2026-11-08T10:00:00Z',
  };

  const mockOrderStats: OrderStats = {
    totalOrders: 100,
    totalValue: 15000,
    countsByStatus: {
      NEW: 11,
      PROCESSING: 19,
      SHIPPED: 20,
      DELIVERED: 35,
      CANCELLED: 15,
    },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), OrderService],
    });

    service = TestBed.inject(OrderService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  function expectGetRequest(url: string) {
    const req = httpMock.expectOne((request) => request.url === url);

    expect(req.request.method).toBe('GET');

    return req;
  }

  describe('getOrders', () => {
    it('should send GET request with default parameters', () => {
      service.getOrders().subscribe();

      const req = expectGetRequest(ordersUrl);

      expect(req.request.params.get('page')).toBe('0');
      expect(req.request.params.get('size')).toBe('10');
      expect(req.request.params.get('sortBy')).toBe('createdAt');
      expect(req.request.params.get('direction')).toBe('desc');
      expect(req.request.params.get('status')).toBeNull();
      expect(req.request.params.get('search')).toBeNull();

      req.flush(emptyOrderPage);
    });

    it('should include status parameter when provided', () => {
      const query: OrderQuery = {
        status: 'SHIPPED',
      };

      service.getOrders(query).subscribe();

      const req = expectGetRequest(ordersUrl);

      expect(req.request.params.get('status')).toBe('SHIPPED');

      req.flush(emptyOrderPage);
    });

    it('should include search parameter when provided', () => {
      const query: OrderQuery = {
        search: 'mySearchText',
      };

      service.getOrders(query).subscribe();

      const req = expectGetRequest(ordersUrl);

      expect(req.request.params.get('search')).toBe('mySearchText');

      req.flush(emptyOrderPage);
    });

    it('should trim the search value', () => {
      const query: OrderQuery = {
        search: '    mySearchText        ',
      };

      service.getOrders(query).subscribe();

      const req = expectGetRequest(ordersUrl);

      expect(req.request.params.get('search')).toBe('mySearchText');

      req.flush(emptyOrderPage);
    });

    it('should not include search parameter when search contains only whitespace', () => {
      const query: OrderQuery = {
        search: '   ',
      };

      service.getOrders(query).subscribe();

      const req = expectGetRequest(ordersUrl);

      expect(req.request.params.get('search')).toBeNull();

      req.flush(emptyOrderPage);
    });

    it('should include custom pagination and sorting parameters', () => {
      const query: OrderQuery = {
        page: 2,
        size: 25,
        sortBy: 'totalAmount',
        direction: 'asc',
      };

      service.getOrders(query).subscribe();

      const req = expectGetRequest(ordersUrl);

      expect(req.request.params.get('page')).toBe('2');
      expect(req.request.params.get('size')).toBe('25');
      expect(req.request.params.get('sortBy')).toBe('totalAmount');
      expect(req.request.params.get('direction')).toBe('asc');

      req.flush(emptyOrderPage);
    });
  });

  describe('getOrderById', () => {
    it('should get order by id', () => {
      const orderId = 1;

      let receivedOrder: Order | undefined;

      service.getOrderById(orderId).subscribe((order) => {
        receivedOrder = order;
      });

      const req = expectGetRequest(`${environment.apiUrl}${API_URLS.orderById(orderId)}`);

      req.flush(mockOrder);

      expect(receivedOrder).toEqual(mockOrder);
    });
  });

  describe('getOrderStats', () => {
    it('should get order statistics', () => {
      let receivedOrderStats: OrderStats | undefined;

      service.getOrderStats().subscribe((orderStats) => {
        receivedOrderStats = orderStats;
      });

      const req = expectGetRequest(`${environment.apiUrl}${API_URLS.orderStats}`);

      req.flush(mockOrderStats);

      expect(receivedOrderStats).toEqual(mockOrderStats);
    });
  });

  it('should create the service', () => {
    expect(service).toBeTruthy();
  });
});
