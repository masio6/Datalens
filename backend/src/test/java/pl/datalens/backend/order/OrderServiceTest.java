package pl.datalens.backend.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
@DisplayName("Order Service Tests")
class OrderServiceTest {

  @Mock private OrderRepository orderRepository;

  @InjectMocks private OrderService orderService;

  private Order createOrder(Long id, OrderStatus status, String amount) {
    Order order = new Order();

    setField(order, "id", id);
    setField(order, "orderNumber", "ORD-2026-%03d".formatted(id));
    setField(order, "customerName", "Jan Kowalski");
    setField(order, "customerEmail", "jan@example.com");
    setField(order, "status", status);
    setField(order, "totalAmount", new BigDecimal(amount));
    setField(order, "currency", "PLN");
    setField(order, "itemsCount", 2);
    setField(order, "createdAt", OffsetDateTime.parse("2026-01-10T10:00:00Z"));

    return order;
  }

  private void setField(Order order, String fieldName, Object value) {
    try {
      Field field = Order.class.getDeclaredField(fieldName);
      field.setAccessible(true);
      field.set(order, value);
    } catch (ReflectiveOperationException exception) {
      throw new AssertionError("Could not set field: " + fieldName, exception);
    }
  }

  @Nested
  @DisplayName("Find all orders")
  class FindAll {

    @Test
    @DisplayName("Should return a page of order responses")
    void shouldReturnPageOfOrderResponses() {
      // Given
      var order = createOrder(1L, OrderStatus.PROCESSING, "150.00");
      Pageable pageable = PageRequest.of(0, 20);
      Page<Order> orders = new PageImpl<>(List.of(order), pageable, 1);

      when(orderRepository.findAll(any(Specification.class), eq(pageable))).thenReturn(orders);

      // When
      Page<OrderResponse> result = orderService.findAll(pageable, null, null);

      // Then
      assertThat(result.getContent()).hasSize(1);
      assertThat(result.getContent().getFirst().id()).isEqualTo(1L);
      assertThat(result.getContent().getFirst().orderNumber()).isEqualTo("ORD-2026-001");
      assertThat(result.getContent().getFirst().status()).isEqualTo(OrderStatus.PROCESSING);
      assertThat(result.getTotalElements()).isEqualTo(1);
      assertThat(result.getNumber()).isZero();

      verify(orderRepository).findAll(any(Specification.class), eq(pageable));
    }

    @Test
    @DisplayName("Should pass status and search filters to repository")
    void shouldPassFiltersToRepository() {
      // Given
      Pageable pageable = PageRequest.of(0, 10);
      when(orderRepository.findAll(any(Specification.class), eq(pageable)))
          .thenReturn(Page.empty(pageable));

      // When
      Page<OrderResponse> result = orderService.findAll(pageable, OrderStatus.PROCESSING, "Jan");

      // Then
      assertThat(result.getContent()).isEmpty();

      verify(orderRepository).findAll(any(Specification.class), eq(pageable));
    }

    @Test
    @DisplayName("Should return an empty page when no orders match")
    void shouldReturnEmptyPageWhenNoOrdersMatch() {
      // Given
      Pageable pageable = PageRequest.of(0, 20);
      when(orderRepository.findAll(any(Specification.class), eq(pageable)))
          .thenReturn(Page.empty(pageable));

      // When
      Page<OrderResponse> result = orderService.findAll(pageable, null, "not-found");

      // Then
      assertThat(result.getContent()).isEmpty();
      assertThat(result.getTotalElements()).isZero();
      assertThat(result.getTotalPages()).isZero();
    }
  }

  @Nested
  @DisplayName("Find order by ID")
  class FindById {

    @Test
    @DisplayName("Should return order when found")
    void shouldReturnOrderWhenFound() {
      // Given
      var order = createOrder(1L, OrderStatus.NEW, "99.99");
      when(orderRepository.findById(1L)).thenReturn(Optional.of(order));

      // When
      OrderResponse result = orderService.findById(1L);

      // Then
      assertThat(result.id()).isEqualTo(1L);
      assertThat(result.orderNumber()).isEqualTo("ORD-2026-001");
      assertThat(result.totalAmount()).isEqualByComparingTo("99.99");
    }

    @Test
    @DisplayName("Should throw 404 when order does not exist")
    void shouldThrow404WhenOrderDoesNotExist() {
      // Given
      when(orderRepository.findById(999L)).thenReturn(Optional.empty());

      // When / Then
      assertThatThrownBy(() -> orderService.findById(999L))
          .isInstanceOf(ResponseStatusException.class)
          .extracting(exception -> ((ResponseStatusException) exception).getStatusCode())
          .isEqualTo(HttpStatus.NOT_FOUND);
    }
  }

  @Nested
  @DisplayName("Get order statistics")
  class GetStats {

    @Test
    @DisplayName("Should return total count, total value and counts by status")
    void shouldReturnOrderStatistics() {
      // Given
      when(orderRepository.count()).thenReturn(10L);
      when(orderRepository.sumTotalAmount()).thenReturn(new BigDecimal("1500.00"));

      when(orderRepository.countByStatus(OrderStatus.NEW)).thenReturn(2L);
      when(orderRepository.countByStatus(OrderStatus.PROCESSING)).thenReturn(3L);
      when(orderRepository.countByStatus(OrderStatus.SHIPPED)).thenReturn(2L);
      when(orderRepository.countByStatus(OrderStatus.DELIVERED)).thenReturn(2L);
      when(orderRepository.countByStatus(OrderStatus.CANCELLED)).thenReturn(1L);

      // When
      OrderStatsResponse result = orderService.getStats();

      // Then
      assertThat(result.totalOrders()).isEqualTo(10L);
      assertThat(result.totalValue()).isEqualByComparingTo("1500.00");
      assertThat(result.countsByStatus())
          .containsEntry(OrderStatus.NEW, 2L)
          .containsEntry(OrderStatus.PROCESSING, 3L)
          .containsEntry(OrderStatus.SHIPPED, 2L)
          .containsEntry(OrderStatus.DELIVERED, 2L)
          .containsEntry(OrderStatus.CANCELLED, 1L)
          .hasSize(OrderStatus.values().length);
    }

    @Test
    @DisplayName("Should return zero totals when there are no orders")
    void shouldReturnZeroTotalsWhenThereAreNoOrders() {
      // Given
      when(orderRepository.count()).thenReturn(0L);
      when(orderRepository.sumTotalAmount()).thenReturn(BigDecimal.ZERO);

      for (OrderStatus status : OrderStatus.values()) {
        when(orderRepository.countByStatus(status)).thenReturn(0L);
      }

      // When
      OrderStatsResponse result = orderService.getStats();

      // Then
      assertThat(result.totalOrders()).isZero();
      assertThat(result.totalValue()).isEqualByComparingTo(BigDecimal.ZERO);
      assertThat(result.countsByStatus().values()).containsOnly(0L);
    }
  }
}
