import { Component, computed, DestroyRef, effect, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { form, FormField } from '@angular/forms/signals';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';

import { OrderService } from '../../services/order-service';
import { Order, ORDER_STATUS_LABELS, OrderStatus } from '../../models/order.model';
import { OrderQuery } from '../../models/order.types';
import { DatePipe } from '@angular/common';

type OrderSortField = 'orderNumber' | 'totalAmount' | 'createdAt';

@Component({
  imports: [FormField, DatePipe],
  selector: 'app-order-list',
  styleUrl: './order-list.css',
  templateUrl: './order-list.html',
})
export class OrderList implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);

  readonly pagination = signal({
    page: 0,
    size: 10,
  });
  readonly statusLabels = ORDER_STATUS_LABELS;

  readonly sorting = signal<{
    field: OrderSortField | null;
    direction: 'asc' | 'desc' | null;
  }>({
    field: null,
    direction: null,
  });
  private readonly searchHistoryStorageKey = 'datalens.order-search-history';

  readonly searchHistory = signal<string[]>([]);
  readonly totalPages = signal(0);
  readonly totalElements = signal(0);
  readonly orders = signal<Order[]>([]);
  readonly isLoading = signal(true);
  readonly skeletonRows = [1, 2, 3, 4, 5];
  readonly errorMessage = signal<string | null>(null);
  readonly orderFilterModel = signal<{
    search: string;
    status: OrderStatus | '';
  }>({
    search: '',
    status: '',
  });

  readonly orderFilterForm = form(this.orderFilterModel);
  constructor() {
    effect(() => {
      this.orderFilterModel();

      this.pagination.update((current) =>
        current.page === 0
          ? current
          : {
              ...current,
              page: 0,
            },
      );
    });
  }
  private readonly requestModel = computed(() => {
    const sorting = this.sorting();

    return {
      ...this.orderFilterModel(),
      ...this.pagination(),
      sortBy: sorting.field,
      direction: sorting.direction,
    };
  });
  private readonly filterChanges$ = toObservable(this.requestModel);

  ngOnInit(): void {
    this.loadSearchHistory();
    this.filterChanges$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(
          (previous, current) =>
            previous.search === current.search &&
            previous.status === current.status &&
            previous.page === current.page &&
            previous.size === current.size &&
            previous.sortBy === current.sortBy &&
            previous.direction === current.direction,
        ),

        tap(() => {
          this.isLoading.set(true);
          this.errorMessage.set(null);
        }),

        switchMap((filters) => {
          const query: OrderQuery = {
            page: filters.page,
            size: filters.size,
          };

          if (filters.sortBy !== null && filters.direction !== null) {
            query.sortBy = filters.sortBy;
            query.direction = filters.direction;
          }
          const search = filters.search.trim();

          if (search !== '') {
            query.search = search;
          }
          if (filters.status !== '') {
            query.status = filters.status;
          }

          return this.orderService.getOrders(query).pipe(
            catchError(() => {
              this.errorMessage.set('Nie udało się załadować zamówień');

              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => {
        if (response !== null) {
          this.orders.set(response.content);
          this.totalPages.set(response.totalPages);
          this.totalElements.set(response.totalElements);
          this.errorMessage.set(null);
        }

        this.isLoading.set(false);
      });
  }

  previousPage(): void {
    this.pagination.update((current) => ({
      ...current,
      page: Math.max(0, current.page - 1),
    }));
  }

  nextPage(): void {
    const current = this.pagination();

    if (current.page >= this.totalPages() - 1) {
      return;
    }

    this.pagination.update((current) => ({
      ...current,
      page: current.page + 1,
    }));
  }

  firstPage(): void {
    this.pagination.update((current) => ({
      ...current,
      page: 0,
    }));
  }

  lastPage(): void {
    this.pagination.update((current) => ({
      ...current,
      page: Math.max(0, this.totalPages() - 1),
    }));
  }

  changePageSize(event: Event): void {
    const input = event.target;

    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const size = input.valueAsNumber;

    if (!Number.isInteger(size) || size < 1) {
      input.value = String(this.pagination().size);
      return;
    }

    this.pagination.update((current) => ({
      ...current,
      page: 0,
      size,
    }));
  }

  private loadSearchHistory(): void {
    try {
      const stored = localStorage.getItem(this.searchHistoryStorageKey);

      if (stored === null) {
        return;
      }

      const parsed: unknown = JSON.parse(stored);

      if (!Array.isArray(parsed)) {
        return;
      }

      const history = parsed
        .filter((value): value is string => typeof value === 'string')
        .map((value) => value.trim())
        .filter((value) => value.length > 0)
        .slice(0, 8);

      this.searchHistory.set(history);
    } catch {
      this.searchHistory.set([]);
    }
  }

  rememberSearch(): void {
    const search = this.orderFilterModel().search.trim();

    if (search === '') {
      return;
    }

    const updatedHistory = [
      search,
      ...this.searchHistory().filter(
        (previousSearch) => previousSearch.toLocaleLowerCase() !== search.toLocaleLowerCase(),
      ),
    ].slice(0, 8);

    this.searchHistory.set(updatedHistory);

    try {
      localStorage.setItem(this.searchHistoryStorageKey, JSON.stringify(updatedHistory));
    } catch {
      return;
    }
  }

  sortBy(fieldSorted: OrderSortField): void {
    const sort = this.sorting();

    if (sort.field !== fieldSorted) {
      this.sorting.set({
        field: fieldSorted,
        direction: 'asc',
      });
    } else if (sort.direction === 'asc') {
      this.sorting.set({
        field: fieldSorted,
        direction: 'desc',
      });
    } else {
      this.sorting.set({
        field: null,
        direction: null,
      });
    }

    this.pagination.update((current) => ({
      ...current,
      page: 0,
    }));
  }

  sortIcon(field: OrderSortField): '↕' | '↑' | '↓' {
    const sort = this.sorting();

    if (sort.field !== field || sort.direction === null) {
      return '↕';
    }

    return sort.direction === 'asc' ? '↑' : '↓';
  }
}
