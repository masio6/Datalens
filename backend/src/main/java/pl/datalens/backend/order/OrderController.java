package pl.datalens.backend.order;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

  private final OrderService orderService;

  public OrderController(OrderService orderService) {
    this.orderService = orderService;
  }

  @GetMapping
  public OrderPageResponse findAll(
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size,
      @RequestParam(defaultValue = "createdAt") String sortBy,
      @RequestParam(defaultValue = "desc") String direction,
      @RequestParam(required = false) OrderStatus status,
      @RequestParam(required = false) String search) {

    if (page < 0) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page cannot be negative");
    }

    if (size < 1 || size > 100) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Size must be between 1 and 100");
    }

    if (!java.util.Set.of("createdAt", "totalAmount", "orderNumber").contains(sortBy)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported sort field");
    }

    Sort.Direction sortDirection;
    try {
      sortDirection = Sort.Direction.fromString(direction);
    } catch (IllegalArgumentException exception) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Direction must be asc or desc");
    }

    if (search != null && search.length() > 100) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Search must not exceed 100 characters");
    }

    Pageable pageable = PageRequest.of(page, size, Sort.by(sortDirection, sortBy));

    return OrderPageResponse.from(orderService.findAll(pageable, status, search));
  }

  @GetMapping("/{id}")
  public OrderResponse findById(@PathVariable Long id) {
    if (id <= 0) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order ID must be positive");
    }

    return orderService.findById(id);
  }

  @GetMapping("/stats")
  public OrderStatsResponse getStats() {
    return orderService.getStats();
  }
}
