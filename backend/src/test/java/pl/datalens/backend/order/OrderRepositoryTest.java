package pl.datalens.backend.order;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
public class OrderRepositoryTest {

  @Autowired private OrderRepository orderRepository;

  @Test
  void shouldReadOrdersFromDatabase() {
    List<Order> orders = orderRepository.findAll();
    assertThat(orders).hasSize(10100);
    assertThat(orders).extracting(Order::getOrderNumber).contains("ORD-2026-001", "ORD-2026-010");
  }
}
