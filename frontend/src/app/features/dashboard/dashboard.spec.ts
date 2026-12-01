import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, Subject, throwError } from 'rxjs';

import { Dashboard } from './dashboard';
import { OrderService } from '../orders/services/order-service';

import type { Order } from '../orders/models/order.model';
import type { OrderStats } from '../orders/models/order-stats.model';
import type { OrderPage } from '../orders/models/order-page.model';
import { LOCALE_ID } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localePl from '@angular/common/locales/pl';
import { provideRouter } from '@angular/router';
registerLocaleData(localePl, 'pl-PL');
describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;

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

  const mockOrder2: Order = {
    id: 2,
    orderNumber: 'ORD-2026-002',
    customerName: 'Jan Kowalski',
    customerEmail: 'Jan@example.com',
    productSummary: 'Monitor',
    status: 'NEW',
    totalAmount: 300,
    currency: 'PLN',
    itemsCount: 2,
    createdAt: '2026-11-09T10:00:00Z',
  };

  const mockStats: OrderStats = {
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

  const mockOrdersPage = {
    content: [mockOrder],
    totalElements: 1,
    totalPages: 1,
    size: 5,
    number: 0,
    first: true,
    last: true,
  };

  const zeroStats: OrderStats = {
    ...mockStats,
    totalOrders: 0,
    totalValue: 0,
    countsByStatus: {
      NEW: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    },
  };

  const orderServiceMock = {
    getOrderStats: () => of(mockStats),
    getOrders: () => of(mockOrdersPage),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        {
          provide: LOCALE_ID,
          useValue: 'pl-PL',
        },
        {
          provide: OrderService,
          useValue: orderServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should load dashboard data on initialization', () => {
    fixture.detectChanges();

    expect(component.stats()).toEqual(mockStats);
    expect(component.recentOrders()).toEqual([mockOrder]);

    expect(component.isLoading()).toBe(false);
    expect(component.isRecentOrdersLoading()).toBe(false);

    expect(component.errorMessage()).toBeNull();
    expect(component.recentOrdersError()).toBeNull();
  });

  it('should set error message when loading order stats fails', () => {
    vi.spyOn(orderServiceMock, 'getOrderStats').mockReturnValue(
      throwError(() => new Error('Server error')),
    );
    fixture.detectChanges();
    expect(component.errorMessage()).toEqual('Nie udało się pobrać statystyk zamówień.');
    expect(component.isLoading()).toEqual(false);
    expect(component.stats()).toBe(null);
  });

  it('should set error message when loading orders fails', () => {
    vi.spyOn(orderServiceMock, 'getOrders').mockReturnValue(
      throwError(() => new Error('Server error')),
    );
    fixture.detectChanges();
    expect(component.recentOrdersError()).toEqual('Nie udało się pobrać ostatnich zamówień.');
    expect(component.isRecentOrdersLoading()).toEqual(false);
    expect(component.recentOrders()).toEqual([]);
  });
  it('should keep loading while stats are being fetched', () => {
    const statsSubject = new Subject<OrderStats>();

    vi.spyOn(orderServiceMock, 'getOrderStats').mockReturnValue(statsSubject.asObservable());

    fixture.detectChanges();
    expect(component.isLoading()).toBe(true);
    expect(component.stats()).toBeNull();
    statsSubject.next(mockStats);
    expect(component.stats()).toEqual(mockStats);
    expect(component.isLoading()).toBe(true);
    statsSubject.complete();
    expect(component.isLoading()).toBe(false);
  });

  it('should keep loading while recent orders are being fetched', () => {
    const ordersSubject = new Subject<OrderPage>();

    vi.spyOn(orderServiceMock, 'getOrders').mockReturnValue(ordersSubject.asObservable());

    fixture.detectChanges();
    expect(component.isRecentOrdersLoading()).toBe(true);
    expect(component.recentOrders()).toEqual([]);
    ordersSubject.next(mockOrdersPage);
    expect(component.recentOrders()).toEqual([mockOrder]);
    expect(component.isRecentOrdersLoading()).toBe(true);
    ordersSubject.complete();

    expect(component.isRecentOrdersLoading()).toBe(false);
  });

  it('should request five most recent orders', () => {
    const getOrdersSpy = vi.spyOn(orderServiceMock, 'getOrders');
    fixture.detectChanges();

    expect(getOrdersSpy).toHaveBeenCalled();
    expect(getOrdersSpy).toHaveBeenCalledTimes(1);
    expect(getOrdersSpy).toHaveBeenCalledWith({
      page: 0,
      size: 5,
      sortBy: 'createdAt',
      direction: 'desc',
    });
  });

  it('should load recent orders even when stats loading fails', () => {
    vi.spyOn(orderServiceMock, 'getOrderStats').mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe('Nie udało się pobrać statystyk zamówień.');
    expect(component.stats()).toBeNull();

    expect(component.recentOrders()).toEqual([mockOrder]);
    expect(component.recentOrdersError()).toBeNull();

    expect(component.isLoading()).toBe(false);
    expect(component.isRecentOrdersLoading()).toBe(false);
  });

  it('should load stats even when recent orders loading fails', () => {
    vi.spyOn(orderServiceMock, 'getOrders').mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    fixture.detectChanges();

    expect(component.stats()).toEqual(mockStats);
    expect(component.errorMessage()).toBeNull();

    expect(component.recentOrders()).toEqual([]);
    expect(component.recentOrdersError()).toBe('Nie udało się pobrać ostatnich zamówień.');

    expect(component.isLoading()).toBe(false);
    expect(component.isRecentOrdersLoading()).toBe(false);
  });

  it('should display recent order number', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const orderNumber = element.querySelector('[data-testid="recent-order-number"]');

    expect(orderNumber).not.toBeNull();

    expect(orderNumber?.textContent?.trim()).toBe('ORD-2026-001');
  });

  it('should display customer name', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const customerNameElement = element.querySelector('[data-testid="customer-name"]');

    expect(customerNameElement).not.toBeNull();
    expect(customerNameElement?.textContent?.trim()).toBe('Anna Kowalska');
  });

  it('should display customer email', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const customerEmailElement = element.querySelector('[data-testid="customer-email"]');

    expect(customerEmailElement).not.toBeNull();
    expect(customerEmailElement?.textContent?.trim()).toBe('anna@example.com');
  });

  it('should display order status', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const orderStatusElement = element.querySelector('[data-testid="recent-order-status"]');

    expect(orderStatusElement).not.toBeNull();
    expect(orderStatusElement?.textContent?.trim()).toBe('Nowe');
  });

  it('should display product summary', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const productSummaryElement = element.querySelector('[data-testid="product-summary"]');

    expect(productSummaryElement).not.toBeNull();
    expect(productSummaryElement?.textContent?.trim()).toBe('Laptop');
  });

  it('should display createdAt', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const createdAtElement = element.querySelector('[data-testid="order-created-at"]');

    expect(createdAtElement).not.toBeNull();
    expect(createdAtElement?.textContent?.trim()).toBe('08.11.2026, 11:00');
  });

  it('should display order items count', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const itemsCount = element.querySelector('[data-testid="order-items-count"]');

    expect(itemsCount).not.toBeNull();
    expect(itemsCount?.textContent?.trim()).toBe('1');
  });

  it('should display formatted order amount', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const orderAmount = element.querySelector('[data-testid="order-amount"]');

    expect(orderAmount).not.toBeNull();

    const amountText = orderAmount?.textContent?.replace(/\s/g, '');

    expect(amountText).toBe('2999,00zł');
  });

  it('should display total orders count', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const totalOrders = element.querySelector('[data-testid="metric-total-orders"]');

    expect(totalOrders?.textContent?.trim()).toBe('100');
  });

  it('should display total orders value', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const totalValue = element.querySelector('[data-testid="metric-total-value"]');

    expect(totalValue).not.toBeNull();

    expect(totalValue?.textContent?.replace(/\s/g, '')).toBe('15000,00zł');
  });

  it('should display processing orders count', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const processingOrders = element.querySelector('[data-testid="metric-processing-orders"]');

    expect(processingOrders?.textContent?.trim()).toBe('19');
  });

  it('should display cancelled orders count', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const cancelledOrders = element.querySelector('[data-testid="metric-cancelled-orders"]');

    expect(cancelledOrders?.textContent?.trim()).toBe('15');
  });

  it('should display stats loading message', () => {
    const statsSubject = new Subject<OrderStats>();

    vi.spyOn(orderServiceMock, 'getOrderStats').mockReturnValue(statsSubject.asObservable());

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const loadingMessage = element.querySelector('[data-testid="stats-loading"]');

    expect(loadingMessage).not.toBeNull();
    expect(loadingMessage?.textContent).toContain('Ładowanie statystyk...');

    statsSubject.complete();
  });

  it('should display stats error message', () => {
    vi.spyOn(orderServiceMock, 'getOrderStats').mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const errorMessage = element.querySelector('[data-testid="stats-error"]');

    expect(errorMessage).not.toBeNull();
    expect(errorMessage?.textContent).toContain('Nie udało się pobrać statystyk zamówień.');
  });

  it('should display recent orders loading message', () => {
    const ordersSubject = new Subject<OrderPage>();

    vi.spyOn(orderServiceMock, 'getOrders').mockReturnValue(ordersSubject.asObservable());

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const loadingMessage = element.querySelector('[data-testid="recent-orders-loading"]');

    expect(loadingMessage).not.toBeNull();
    expect(loadingMessage?.textContent).toContain('Ładowanie zamówień...');

    ordersSubject.complete();
  });

  it('should display recent orders error message', () => {
    vi.spyOn(orderServiceMock, 'getOrders').mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const errorMessage = element.querySelector('[data-testid="recent-orders-error"]');

    expect(errorMessage).not.toBeNull();
    expect(errorMessage?.textContent).toContain('Nie udało się pobrać ostatnich zamówień.');
  });

  it('should display multiple recent orders', () => {
    vi.spyOn(orderServiceMock, 'getOrders').mockReturnValue(
      of({
        ...mockOrdersPage,
        content: [mockOrder, mockOrder2],
        totalElements: 2,
      }),
    );

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const orderRows = element.querySelectorAll('[data-testid="recent-order-row"]');

    const orderNumbers = element.querySelectorAll('[data-testid="recent-order-number"]');

    expect(orderRows).toHaveLength(2);

    const receivedOrderNumbers = Array.from(orderNumbers, (element) => element.textContent?.trim());

    expect(receivedOrderNumbers).toEqual(['ORD-2026-001', 'ORD-2026-002']);
  });

  it('should display empty state when orders list is empty', () => {
    vi.spyOn(orderServiceMock, 'getOrders').mockReturnValue(
      of({
        ...mockOrdersPage,
        content: [],
        totalElements: 0,
        totalPages: 0,
      }),
    );

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const recentOrdersTable = element.querySelector('[data-testid="recent-orders-table"]');

    const emptyMessage = element.querySelector('[data-testid="recent-orders-empty"]');

    expect(recentOrdersTable).toBeNull();

    expect(emptyMessage).not.toBeNull();

    expect(emptyMessage?.textContent?.trim()).toBe('Brak zamówień do wyświetlenia.');
  });

  it('should display zero percent when there are no orders', () => {
    vi.spyOn(orderServiceMock, 'getOrderStats').mockReturnValue(of(zeroStats));

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const percentageOrdersElement = element.querySelectorAll('[data-testid="status-percentage"]');

    expect(percentageOrdersElement).toHaveLength(5);

    const elementsList = Array.from(percentageOrdersElement, (percentageOrder) =>
      percentageOrder.textContent?.trim(),
    );

    expect(elementsList).toEqual(['0%', '0%', '0%', '0%', '0%']);
  });

  it('should display all order statuses', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const statusElements = element.querySelectorAll('[data-testid="dashboard-status-name"]');

    expect(statusElements).toHaveLength(5);

    const receivedStatuses = Array.from(statusElements, (status) => status.textContent?.trim());

    expect(receivedStatuses).toEqual([
      'Nowe',
      'W realizacji',
      'Wysłane',
      'Dostarczone',
      'Anulowane',
    ]);
  });

  it('should display correct count for each order status', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const statusCounts = element.querySelectorAll('[data-testid="status-count"]');

    expect(statusCounts).toHaveLength(5);

    const receivedCounts = Array.from(statusCounts, (status) => status.textContent?.trim());

    expect(receivedCounts).toEqual(['11', '19', '20', '35', '15']);
  });

  it('should display correct percentage for each order status', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const percentages = element.querySelectorAll('[data-testid="status-percentage"]');

    expect(percentages).toHaveLength(5);

    const receivedPercentages = Array.from(percentages, (percentage) =>
      percentage.textContent?.trim(),
    );

    expect(receivedPercentages).toEqual(['11%', '19%', '20%', '35%', '15%']);
  });

  it('should display correct progress values for each order status', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const progressElements = element.querySelectorAll<HTMLProgressElement>(
      '[data-testid="status-progress"]',
    );

    expect(progressElements).toHaveLength(5);

    const receivedValues = Array.from(progressElements, (progress) => progress.value);

    const receivedMaxValues = Array.from(progressElements, (progress) => progress.max);

    expect(receivedValues).toEqual([11, 19, 20, 35, 15]);
    expect(receivedMaxValues).toEqual([100, 100, 100, 100, 100]);
  });

  it('should use one as maximum progress value when there are no orders', () => {
    vi.spyOn(orderServiceMock, 'getOrderStats').mockReturnValue(of(zeroStats));

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const progressElements = element.querySelectorAll<HTMLProgressElement>(
      '[data-testid="status-progress"]',
    );

    expect(progressElements).toHaveLength(5);

    const receivedValues = Array.from(progressElements, (progress) => progress.value);

    const receivedMaxValues = Array.from(progressElements, (progress) => progress.max);

    expect(receivedValues).toEqual([0, 0, 0, 0, 0]);
    expect(receivedMaxValues).toEqual([1, 1, 1, 1, 1]);
  });

  it('should unsubscribe from observables when component is destroyed', () => {
    const statsTeardown = vi.fn();
    const ordersTeardown = vi.fn();

    vi.spyOn(orderServiceMock, 'getOrderStats').mockReturnValue(
      new Observable<OrderStats>(() => {
        return () => statsTeardown();
      }),
    );

    vi.spyOn(orderServiceMock, 'getOrders').mockReturnValue(
      new Observable<OrderPage>(() => {
        return () => ordersTeardown();
      }),
    );

    fixture.detectChanges();
    expect(statsTeardown).not.toHaveBeenCalled();
    expect(ordersTeardown).not.toHaveBeenCalled();
    fixture.destroy();
    expect(statsTeardown).toHaveBeenCalledTimes(1);
    expect(ordersTeardown).toHaveBeenCalledTimes(1);
  });

  it('should navigate to orders page through link', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const ordersLink = element.querySelector<HTMLAnchorElement>('[data-testid="orders-link"]');

    expect(ordersLink).not.toBeNull();
    expect(ordersLink?.getAttribute('href')).toBe('/orders');
  });

  it('should apply correct CSS class for shipped order', () => {
    const shippedOrder: Order = {
      ...mockOrder,
      status: 'SHIPPED',
    };

    vi.spyOn(orderServiceMock, 'getOrders').mockReturnValue(
      of({
        ...mockOrdersPage,
        content: [shippedOrder],
      }),
    );

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const statusElement = element.querySelector('[data-testid="recent-order-status"]');

    expect(statusElement).not.toBeNull();
    expect(statusElement?.textContent?.trim()).toBe('Wysłane');
    expect(statusElement?.classList).toContain('status-shipped');
  });

  it('should display recent orders when stats loading fails', async () => {
    vi.spyOn(orderServiceMock, 'getOrderStats').mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    vi.spyOn(orderServiceMock, 'getOrders').mockReturnValue(of(mockOrdersPage));

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.recentOrders()).toHaveLength(1);
    expect(component.recentOrders()[0].orderNumber).toBe('ORD-2026-001');

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('[data-testid="stats-error"]')).not.toBeNull();
    expect(element.querySelector('[data-testid="recent-orders-table"]')).not.toBeNull();
    expect(element.querySelector('[data-testid="recent-order-number"]')?.textContent?.trim()).toBe(
      'ORD-2026-001',
    );
  });
});
