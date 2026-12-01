package pl.datalens.backend.order;

import java.util.Locale;
import org.springframework.data.jpa.domain.Specification;

public final class OrderSpecifications {

  private OrderSpecifications() {}

  public static Specification<Order> hasStatus(OrderStatus status) {
    return (root, query, cb) ->
        status == null ? cb.conjunction() : cb.equal(root.get("status"), status);
  }

  public static Specification<Order> matchesSearch(String search) {
    return (root, query, cb) -> {
      if (search == null || search.isBlank()) {
        return cb.conjunction();
      }

      String pattern = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";

      return cb.or(
          cb.like(cb.lower(root.get("orderNumber")), pattern),
          cb.like(cb.lower(root.get("customerName")), pattern));
    };
  }
}
