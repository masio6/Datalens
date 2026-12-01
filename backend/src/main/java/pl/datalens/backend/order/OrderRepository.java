package pl.datalens.backend.order;

import java.math.BigDecimal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface OrderRepository
    extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

  long countByStatus(OrderStatus status);

  @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o")
  BigDecimal sumTotalAmount();
}
