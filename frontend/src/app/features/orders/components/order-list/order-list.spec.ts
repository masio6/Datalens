import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LOCALE_ID } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { registerLocaleData } from '@angular/common';
import localePl from '@angular/common/locales/pl';
import { OrderList } from './order-list';
import { OrderService } from '../../services/order-service';
import { Order } from '../../models/order.model';
registerLocaleData(localePl, 'pl-PL');
describe('OrderList', () => {
  let component: OrderList;
  let fixture: ComponentFixture<OrderList>;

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

  const mockOrdersPage = {
    content: [mockOrder],
    totalElements: 1,
    totalPages: 3,
    size: 10,
    number: 0,
    first: true,
    last: false,
  };

  const emptyOrders = {
    content: [],
    totalElements: 0,
    totalPages: 0,
    size: 10,
    number: 0,
    first: true,
    last: true,
  };

  const orderServiceMock = {
    getOrders: vi.fn(() => of(mockOrdersPage)),
  };

  const searchHistoryStorageKey = 'datalens.order-search-history';

  async function flushDebounce(): Promise<void> {
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(300);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    localStorage.clear();

    orderServiceMock.getOrders.mockReset();
    orderServiceMock.getOrders.mockReturnValue(of(mockOrdersPage));

    await TestBed.configureTestingModule({
      imports: [OrderList],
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

    fixture = TestBed.createComponent(OrderList);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    fixture.destroy();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load orders from the service', async () => {
    vi.useFakeTimers();

    fixture.detectChanges();
    await flushDebounce();

    expect(component.orders()).toEqual([mockOrder]);
    expect(component.totalPages()).toBe(3);
    expect(component.totalElements()).toBe(1);
    expect(component.errorMessage()).toBeNull();
    expect(component.isLoading()).toBe(false);
  });

  it('should display orders returned by the service', async () => {
    vi.useFakeTimers();

    fixture.detectChanges();
    await flushDebounce();

    const element: HTMLElement = fixture.nativeElement;
    const ordersElementRows = element.querySelectorAll('[data-testid="orders-row"]');

    expect(ordersElementRows).toHaveLength(1);
  });

  it('should load orders with default pagination', async () => {
    vi.useFakeTimers();

    const getOrdersSpy = orderServiceMock.getOrders;

    fixture.detectChanges();
    await flushDebounce();

    expect(getOrdersSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 0,
        size: 10,
      }),
    );
  });

  it('should debounce search input before filtering orders', async () => {
    vi.useFakeTimers();

    const getOrdersSpy = orderServiceMock.getOrders;

    fixture.detectChanges();
    await flushDebounce();

    getOrdersSpy.mockClear();

    const element: HTMLElement = fixture.nativeElement;
    const searchInput = element.querySelector<HTMLInputElement>(
      '[data-testid="orders-search-input"]',
    );

    expect(searchInput).not.toBeNull();

    if (!searchInput) {
      return;
    }

    searchInput.value = 'Laptop';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));

    fixture.detectChanges();

    await vi.advanceTimersByTimeAsync(299);

    expect(getOrdersSpy).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    fixture.detectChanges();

    expect(getOrdersSpy).toHaveBeenCalledTimes(1);
    expect(getOrdersSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        search: 'Laptop',
      }),
    );
  });

  it('should reset pagination when search term changes', async () => {
    vi.useFakeTimers();

    fixture.detectChanges();
    await flushDebounce();

    component.pagination.update((current) => ({
      ...current,
      page: 2,
    }));

    component.orderFilterModel.update((current) => ({
      ...current,
      search: 'Laptop',
    }));

    await flushDebounce();

    expect(component.pagination().page).toBe(0);
  });

  it('should include selected status in request', async () => {
    vi.useFakeTimers();

    const getOrdersSpy = orderServiceMock.getOrders;

    fixture.detectChanges();
    await flushDebounce();

    getOrdersSpy.mockClear();

    component.orderFilterModel.update((current) => ({
      ...current,
      status: 'NEW',
    }));

    await flushDebounce();

    expect(getOrdersSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'NEW',
      }),
    );
  });

  it('should not include status when it is not selected', async () => {
    vi.useFakeTimers();

    const getOrdersSpy = orderServiceMock.getOrders;

    fixture.detectChanges();
    await flushDebounce();

    expect(getOrdersSpy).toHaveBeenCalledWith(
      expect.not.objectContaining({
        status: expect.anything(),
      }),
    );
  });

  it('should reset pagination when status changes', async () => {
    vi.useFakeTimers();

    fixture.detectChanges();
    await flushDebounce();

    component.pagination.update((current) => ({
      ...current,
      page: 2,
    }));

    component.orderFilterModel.update((current) => ({
      ...current,
      status: 'NEW',
    }));

    await flushDebounce();

    expect(component.pagination().page).toBe(0);
  });

  it('should display empty state when no orders are returned', async () => {
    vi.useFakeTimers();

    orderServiceMock.getOrders.mockReturnValue(of(emptyOrders));

    fixture.detectChanges();
    await flushDebounce();

    const element: HTMLElement = fixture.nativeElement;

    const emptyState = element.querySelector<HTMLParagraphElement>(
      '[data-testid="orders-empty-state-text"]',
    );

    const ordersTable = element.querySelector('[data-testid="orders-table"]');

    expect(emptyState).not.toBeNull();
    expect(emptyState?.textContent?.trim()).toBe('Nie znaleziono zamówień dla wybranych filtrów.');
    expect(ordersTable).toBeNull();
  });

  it('should display error message when loading orders fails', async () => {
    vi.useFakeTimers();

    orderServiceMock.getOrders.mockReturnValue(throwError(() => new Error('server error')));

    fixture.detectChanges();
    await flushDebounce();

    expect(component.errorMessage()).toBe('Nie udało się załadować zamówień');
    expect(component.isLoading()).toBe(false);

    const element: HTMLElement = fixture.nativeElement;

    const errorElement = element.querySelector('[data-testid="orders-error"]');

    const ordersTable = element.querySelector('[data-testid="orders-table"]');

    expect(errorElement).not.toBeNull();
    expect(ordersTable).toBeNull();
  });

  it('should load orders from selected page', async () => {
    vi.useFakeTimers();

    const getOrdersSpy = orderServiceMock.getOrders;

    fixture.detectChanges();
    await flushDebounce();

    getOrdersSpy.mockClear();

    component.pagination.update((current) => ({
      ...current,
      page: 2,
    }));

    await flushDebounce();

    expect(getOrdersSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
      }),
    );
  });

  it('should update page size when valid value is provided', () => {
    component.pagination.update((current) => ({
      ...current,
      page: 2,
    }));

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const pageSize = element.querySelector<HTMLInputElement>('[data-testid="orders-page-size"]');

    expect(pageSize).not.toBeNull();

    if (!pageSize) {
      return;
    }

    pageSize.value = '15';
    pageSize.dispatchEvent(new Event('change'));

    expect(component.pagination()).toEqual({
      page: 0,
      size: 15,
    });
  });

  it('should reject invalid page size', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    const pageSize = element.querySelector<HTMLInputElement>('[data-testid="orders-page-size"]');

    expect(pageSize).not.toBeNull();

    if (!pageSize) {
      return;
    }

    pageSize.value = '0';
    pageSize.dispatchEvent(new Event('change'));

    expect(component.pagination()).toEqual({
      page: 0,
      size: 10,
    });

    expect(pageSize.value).toBe('10');
  });

  it('should navigate to the last page', () => {
    component.totalPages.set(5);

    component.lastPage();

    expect(component.pagination().page).toBe(4);
  });

  it('should not navigate beyond the last page', () => {
    component.totalPages.set(3);

    component.pagination.update((current) => ({
      ...current,
      page: 2,
    }));

    component.nextPage();

    expect(component.pagination().page).toBe(2);
  });

  it('should not navigate before the first page', () => {
    component.previousPage();

    expect(component.pagination().page).toBe(0);
  });

  it('should sort ascending on first click', () => {
    component.sortBy('orderNumber');

    expect(component.sorting()).toEqual({
      field: 'orderNumber',
      direction: 'asc',
    });
  });

  it('should sort descending on second click', () => {
    component.sortBy('orderNumber');
    component.sortBy('orderNumber');

    expect(component.sorting()).toEqual({
      field: 'orderNumber',
      direction: 'desc',
    });
  });

  it('should clear sorting on third click', () => {
    component.sortBy('orderNumber');
    component.sortBy('orderNumber');
    component.sortBy('orderNumber');

    expect(component.sorting()).toEqual({
      field: null,
      direction: null,
    });
  });

  it('should start ascending when a different sort field is selected', () => {
    component.sortBy('orderNumber');
    component.sortBy('orderNumber');
    component.sortBy('totalAmount');

    expect(component.sorting()).toEqual({
      field: 'totalAmount',
      direction: 'asc',
    });
  });

  it('should return correct sort icon', () => {
    expect(component.sortIcon('orderNumber')).toBe('↕');

    component.sortBy('orderNumber');

    expect(component.sortIcon('orderNumber')).toBe('↑');

    component.sortBy('orderNumber');

    expect(component.sortIcon('orderNumber')).toBe('↓');

    component.sortBy('orderNumber');

    expect(component.sortIcon('orderNumber')).toBe('↕');
  });

  it('should restore recent search terms from localStorage', () => {
    localStorage.setItem(searchHistoryStorageKey, JSON.stringify(['Laptop', 'Telefon', 'Monitor']));

    fixture.detectChanges();

    expect(component.searchHistory()).toEqual(['Laptop', 'Telefon', 'Monitor']);
  });

  it('should ignore invalid data stored in localStorage', () => {
    localStorage.setItem(searchHistoryStorageKey, '{invalid json');

    fixture.detectChanges();

    expect(component.searchHistory()).toEqual([]);
  });

  it('should ignore non-string and empty search history entries', () => {
    localStorage.setItem(
      searchHistoryStorageKey,
      JSON.stringify([' Laptop ', 123, '', null, 'Monitor']),
    );

    fixture.detectChanges();

    expect(component.searchHistory()).toEqual(['Laptop', 'Monitor']);
  });

  it('should limit restored search history to 8 entries', () => {
    const history = [
      'Laptop',
      'Telefon',
      'Monitor',
      'Klawiatura',
      'Mysz',
      'Tablet',
      'Drukarka',
      'Słuchawki',
      'Kamera',
    ];

    localStorage.setItem(searchHistoryStorageKey, JSON.stringify(history));

    fixture.detectChanges();

    expect(component.searchHistory()).toHaveLength(8);
    expect(component.searchHistory()).toEqual(history.slice(0, 8));
  });

  it('should save search term to localStorage', () => {
    component.orderFilterModel.update((current) => ({
      ...current,
      search: 'Laptop',
    }));

    component.rememberSearch();

    expect(component.searchHistory()).toEqual(['Laptop']);

    expect(localStorage.getItem(searchHistoryStorageKey)).toBe(JSON.stringify(['Laptop']));
  });

  it('should not save empty search term', () => {
    component.orderFilterModel.update((current) => ({
      ...current,
      search: '   ',
    }));

    component.rememberSearch();

    expect(component.searchHistory()).toEqual([]);
    expect(localStorage.getItem(searchHistoryStorageKey)).toBeNull();
  });

  it('should move duplicate search term to the beginning of history', () => {
    localStorage.setItem(searchHistoryStorageKey, JSON.stringify(['Laptop', 'Telefon', 'Monitor']));

    fixture.detectChanges();

    component.orderFilterModel.update((current) => ({
      ...current,
      search: 'laptop',
    }));

    component.rememberSearch();

    expect(component.searchHistory()).toEqual(['laptop', 'Telefon', 'Monitor']);
  });

  it('should limit search history to 8 entries when saving a new term', () => {
    const history = [
      'Laptop',
      'Telefon',
      'Monitor',
      'Klawiatura',
      'Mysz',
      'Tablet',
      'Drukarka',
      'Słuchawki',
    ];

    localStorage.setItem(searchHistoryStorageKey, JSON.stringify(history));

    fixture.detectChanges();

    component.orderFilterModel.update((current) => ({
      ...current,
      search: 'Kamera',
    }));

    component.rememberSearch();

    expect(component.searchHistory()).toHaveLength(8);
    expect(component.searchHistory()).toEqual(['Kamera', ...history.slice(0, 7)]);
  });
});
