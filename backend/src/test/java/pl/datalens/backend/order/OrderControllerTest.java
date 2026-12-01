package pl.datalens.backend.order;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

@WebMvcTest(OrderController.class)
@DisplayName("Order Controller Tests")
class OrderControllerTest {

  @Autowired private MockMvc mockMvc;

  @MockitoBean private OrderService orderService;

  private OrderResponse createOrderResponse(Long id) {
    return new OrderResponse(
        id,
        "ORD-2026-%03d".formatted(id),
        "Jan Kowalski",
        "jan@example.com",
        "Laptop",
        OrderStatus.PROCESSING,
        new BigDecimal("150.00"),
        "PLN",
        2,
        OffsetDateTime.parse("2026-01-10T10:00:00Z"));
  }

  @Nested
  @DisplayName("GET /api/orders")
  class GetOrders {

    @Nested
    @DisplayName("Successful requests")
    class SuccessfulRequests {

      @Test
      @DisplayName("Should return paginated orders")
      void shouldReturnPaginatedOrders() throws Exception {
        // Given
        var order = createOrderResponse(1L);
        Page<OrderResponse> page = new PageImpl<>(List.of(order), PageRequest.of(0, 20), 1);

        when(orderService.findAll(any(Pageable.class), eq(null), eq(null))).thenReturn(page);

        // When / Then
        mockMvc
            .perform(get("/api/orders"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content.length()").value(1))
            .andExpect(jsonPath("$.content[0].orderNumber").value("ORD-2026-001"))
            .andExpect(jsonPath("$.page").value(0))
            .andExpect(jsonPath("$.size").value(20))
            .andExpect(jsonPath("$.totalElements").value(1))
            .andExpect(jsonPath("$.totalPages").value(1))
            .andExpect(jsonPath("$.hasNext").value(false));
      }

      @Test
      @DisplayName("Should pass status and search filters to service")
      void shouldPassFiltersToService() throws Exception {
        // Given
        when(orderService.findAll(any(Pageable.class), eq(OrderStatus.PROCESSING), eq("Jan")))
            .thenReturn(new PageImpl<>(List.of(createOrderResponse(1L)), PageRequest.of(0, 20), 1));

        // When / Then
        mockMvc
            .perform(get("/api/orders").param("status", "PROCESSING").param("search", "Jan"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content.length()").value(1));

        verify(orderService).findAll(any(Pageable.class), eq(OrderStatus.PROCESSING), eq("Jan"));
      }

      @Test
      @DisplayName("Should return empty page when no orders match")
      void shouldReturnEmptyPageWhenNoOrdersMatch() throws Exception {
        // Given
        when(orderService.findAll(any(Pageable.class), eq(null), eq("does-not-exist")))
            .thenReturn(Page.empty(PageRequest.of(0, 20)));

        // When / Then
        mockMvc
            .perform(get("/api/orders").param("search", "does-not-exist"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content.length()").value(0))
            .andExpect(jsonPath("$.totalElements").value(0))
            .andExpect(jsonPath("$.totalPages").value(0))
            .andExpect(jsonPath("$.hasNext").value(false));
      }
    }

    @Nested
    @DisplayName("Request validation")
    class RequestValidation {

      @Test
      @DisplayName("Should return 400 when page is negative")
      void shouldReturn400WhenPageIsNegative() throws Exception {
        mockMvc.perform(get("/api/orders").param("page", "-1")).andExpect(status().isBadRequest());

        verify(orderService, never()).findAll(any(Pageable.class), any(), any());
      }

      @Test
      @DisplayName("Should return 400 when size is zero")
      void shouldReturn400WhenSizeIsZero() throws Exception {
        mockMvc.perform(get("/api/orders").param("size", "0")).andExpect(status().isBadRequest());
      }

      @Test
      @DisplayName("Should return 400 when size exceeds 100")
      void shouldReturn400WhenSizeExceedsLimit() throws Exception {
        mockMvc.perform(get("/api/orders").param("size", "101")).andExpect(status().isBadRequest());
      }

      @Test
      @DisplayName("Should return 400 when sort field is unsupported")
      void shouldReturn400WhenSortFieldIsUnsupported() throws Exception {
        mockMvc
            .perform(get("/api/orders").param("sortBy", "customerEmail"))
            .andExpect(status().isBadRequest());
      }

      @Test
      @DisplayName("Should return 400 when sort direction is invalid")
      void shouldReturn400WhenDirectionIsInvalid() throws Exception {
        mockMvc
            .perform(get("/api/orders").param("direction", "sideways"))
            .andExpect(status().isBadRequest());
      }

      @Test
      @DisplayName("Should return 400 when search exceeds 100 characters")
      void shouldReturn400WhenSearchExceedsLimit() throws Exception {
        // Given
        String search = "a".repeat(101);

        // When / Then
        mockMvc
            .perform(get("/api/orders").param("search", search))
            .andExpect(status().isBadRequest());

        verify(orderService, never()).findAll(any(Pageable.class), any(), any());
      }

      @Test
      @DisplayName("Should return 400 when status is invalid")
      void shouldReturn400WhenStatusIsInvalid() throws Exception {
        mockMvc
            .perform(get("/api/orders").param("status", "UNKNOWN"))
            .andExpect(status().isBadRequest());
      }
    }
  }

  @Nested
  @DisplayName("GET /api/orders/{id}")
  class GetOrderById {

    @Nested
    @DisplayName("Successful requests")
    class SuccessfulRequests {

      @Test
      @DisplayName("Should return order when found")
      void shouldReturnOrderWhenFound() throws Exception {
        // Given
        when(orderService.findById(1L)).thenReturn(createOrderResponse(1L));

        // When / Then
        mockMvc
            .perform(get("/api/orders/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(1))
            .andExpect(jsonPath("$.orderNumber").value("ORD-2026-001"));
      }
    }

    @Nested
    @DisplayName("Request validation and errors")
    class RequestValidationAndErrors {

      @Test
      @DisplayName("Should return 400 when ID is not positive")
      void shouldReturn400WhenIdIsNotPositive() throws Exception {
        mockMvc.perform(get("/api/orders/0")).andExpect(status().isBadRequest());
      }

      @Test
      @DisplayName("Should return 404 when order does not exist")
      void shouldReturn404WhenOrderDoesNotExist() throws Exception {
        // Given
        when(orderService.findById(999999L))
            .thenThrow(
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found: 999999"));

        // When / Then
        mockMvc.perform(get("/api/orders/999999")).andExpect(status().isNotFound());
      }
    }
  }

  @Nested
  @DisplayName("GET /api/orders/stats")
  class GetStats {

    @Test
    @DisplayName("Should return order statistics")
    void shouldReturnOrderStatistics() throws Exception {
      // Given
      var stats =
          new OrderStatsResponse(
              10,
              new BigDecimal("1500.00"),
              Map.of(
                  OrderStatus.NEW, 2L,
                  OrderStatus.PROCESSING, 3L,
                  OrderStatus.SHIPPED, 2L,
                  OrderStatus.DELIVERED, 2L,
                  OrderStatus.CANCELLED, 1L));

      when(orderService.getStats()).thenReturn(stats);

      // When / Then
      mockMvc
          .perform(get("/api/orders/stats"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.totalOrders").value(10))
          .andExpect(jsonPath("$.totalValue").value(1500.00))
          .andExpect(jsonPath("$.countsByStatus.PROCESSING").value(3));
    }
  }
}
