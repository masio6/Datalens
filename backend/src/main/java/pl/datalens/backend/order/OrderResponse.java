package pl.datalens.backend.order;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record OrderResponse(
    Long id,
    String orderNumber,
    String customerName,
    String customerEmail,
    String productSummary,
    OrderStatus status,
    BigDecimal totalAmount,
    String currency,
    Integer itemsCount,
    OffsetDateTime createdAt) {
  public static OrderResponse from(Order order) {
    return new OrderResponse(
        order.getId(),
        order.getOrderNumber(),
        order.getCustomerName(),
        order.getCustomerEmail(),
        order.getProductSummary(),
        order.getStatus(),
        order.getTotalAmount(),
        order.getCurrency(),
        order.getItemsCount(),
        order.getCreatedAt());
  }
}
