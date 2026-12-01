import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { OrderService } from '../orders/services/order-service';
import type { OrderStats } from '../orders/models/order-stats.model';
import { Order, ORDER_STATUS_LABELS, OrderStatus } from '../orders/models/order.model';
import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  imports: [CurrencyPipe, DecimalPipe, DatePipe, RouterLink],
})
export class Dashboard implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);

  readonly stats = signal<OrderStats | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly recentOrders = signal<Order[]>([]);
  readonly isRecentOrdersLoading = signal(false);
  readonly recentOrdersError = signal<string | null>(null);

  readonly statusItems: { key: OrderStatus; label: string }[] = [
    { key: 'NEW', label: 'Nowe' },
    { key: 'PROCESSING', label: 'W realizacji' },
    { key: 'SHIPPED', label: 'Wysłane' },
    { key: 'DELIVERED', label: 'Dostarczone' },
    { key: 'CANCELLED', label: 'Anulowane' },
  ];

  readonly statusLabels = ORDER_STATUS_LABELS;

  ngOnInit(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.loadRecentOrders();

    this.orderService
      .getOrderStats()
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (stats) => {
          this.stats.set(stats);
        },
        error: () => {
          this.errorMessage.set('Nie udało się pobrać statystyk zamówień.');
        },
      });
  }

  private loadRecentOrders(): void {
    this.isRecentOrdersLoading.set(true);
    this.recentOrdersError.set(null);

    this.orderService
      .getOrders({
        page: 0,
        size: 5,
        sortBy: 'createdAt',
        direction: 'desc',
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isRecentOrdersLoading.set(false)),
      )
      .subscribe({
        next: (response) => {
          this.recentOrders.set(response.content);
        },
        error: () => {
          this.recentOrdersError.set('Nie udało się pobrać ostatnich zamówień.');
        },
      });
  }
}
