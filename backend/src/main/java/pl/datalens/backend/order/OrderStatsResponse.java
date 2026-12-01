package pl.datalens.backend.order;

import java.math.BigDecimal;
import java.util.Map;

public record OrderStatsResponse(
    long totalOrders, BigDecimal totalValue, Map<OrderStatus, Long> countsByStatus) {}
