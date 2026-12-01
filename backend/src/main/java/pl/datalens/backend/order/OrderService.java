package pl.datalens.backend.order;

import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class OrderService {

  private final OrderRepository orderRepository;

  public OrderService(OrderRepository orderRepository) {
    this.orderRepository = orderRepository;
  }

  public Page<OrderResponse> findAll(Pageable pageable, OrderStatus status, String search) {
    Specification<Order> specification =
        OrderSpecifications.hasStatus(status).and(OrderSpecifications.matchesSearch(search));

    return orderRepository.findAll(specification, pageable).map(OrderResponse::from);
  }

  public OrderResponse findById(Long id) {
    return orderRepository
        .findById(id)
        .map(OrderResponse::from)
        .orElseThrow(
            () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found: " + id));
  }

  public OrderStatsResponse getStats() {
    Map<OrderStatus, Long> countsByStatus =
        java.util.Arrays.stream(OrderStatus.values())
            .collect(
                java.util.stream.Collectors.toMap(
                    status -> status, orderRepository::countByStatus));

    return new OrderStatsResponse(
        orderRepository.count(), orderRepository.sumTotalAmount(), countsByStatus);
  }
}
