package pl.datalens.backend.order;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.jdbc.core.JdbcTemplate;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@DisplayName("Order specifications")
class OrderSpecificationsTest {

  @Autowired private OrderRepository orderRepository;

  @Autowired private JdbcTemplate jdbcTemplate;

  @BeforeEach
  void setUp() {
    jdbcTemplate.update(
        """
                INSERT INTO orders (
                    order_number,
                    customer_name,
                    customer_email,
                    product_summary,
                    status,
                    total_amount,
                    currency,
                    items_count,
                    created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                """,
        "SPEC-TEST-001",
        "Jan Kowalski",
        "jan.spec@example.com",
        "klawiatura i mysz",
        "NEW",
        new BigDecimal("100.00"),
        "PLN",
        2);

    jdbcTemplate.update(
        """
                INSERT INTO orders (
                    order_number,
                    customer_name,
                    customer_email,
                    product_summary,
                    status,
                    total_amount,
                    currency,
                    items_count,
                    created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                """,
        "SPEC-TEST-002",
        "Anna Nowak",
        "anna.spec@example.com",
        "Laptop",
        "SHIPPED",
        new BigDecimal("250.00"),
        "PLN",
        1);
  }

  @Nested
  @DisplayName("Status filtering")
  class StatusFiltering {

    @Test
    @DisplayName("Should return only orders with the selected status")
    void shouldReturnOrdersWithSelectedStatus() {
      List<Order> result =
          orderRepository.findAll(OrderSpecifications.hasStatus(OrderStatus.SHIPPED));

      assertThat(result)
          .extracting(Order::getOrderNumber)
          .contains("SPEC-TEST-002")
          .doesNotContain("SPEC-TEST-001");
    }

    @Test
    @DisplayName("Should return orders with any status when status is null")
    void shouldReturnOrdersWithAnyStatusWhenStatusIsNull() {
      List<Order> result = orderRepository.findAll(OrderSpecifications.hasStatus(null));

      assertThat(result)
          .extracting(Order::getOrderNumber)
          .contains("SPEC-TEST-001", "SPEC-TEST-002");
    }
  }

  @Nested
  @DisplayName("Search filtering")
  class SearchFiltering {

    @Test
    @DisplayName("Should find an order by order number")
    void shouldFindOrderByOrderNumber() {
      List<Order> result =
          orderRepository.findAll(OrderSpecifications.matchesSearch("SPEC-TEST-001"));

      assertThat(result).extracting(Order::getOrderNumber).containsExactly("SPEC-TEST-001");
    }

    @Test
    @DisplayName("Should find an order by customer name")
    void shouldFindOrderByCustomerName() {
      List<Order> result = orderRepository.findAll(OrderSpecifications.matchesSearch("Anna Nowak"));

      assertThat(result).extracting(Order::getOrderNumber).containsExactly("SPEC-TEST-002");
    }

    @Test
    @DisplayName("Should ignore letter case when searching")
    void shouldIgnoreLetterCaseWhenSearching() {
      List<Order> result = orderRepository.findAll(OrderSpecifications.matchesSearch("aNnA nOwAk"));

      assertThat(result).extracting(Order::getOrderNumber).containsExactly("SPEC-TEST-002");
    }

    @Test
    @DisplayName("Should trim whitespace from the search phrase")
    void shouldTrimWhitespaceFromSearchPhrase() {
      List<Order> result =
          orderRepository.findAll(OrderSpecifications.matchesSearch("  Anna Nowak  "));

      assertThat(result).extracting(Order::getOrderNumber).containsExactly("SPEC-TEST-002");
    }

    @Test
    @DisplayName("Should return orders without search filtering when search is null")
    void shouldReturnOrdersWhenSearchIsNull() {
      List<Order> result = orderRepository.findAll(OrderSpecifications.matchesSearch(null));

      assertThat(result)
          .extracting(Order::getOrderNumber)
          .contains("SPEC-TEST-001", "SPEC-TEST-002");
    }

    @Test
    @DisplayName("Should return orders without search filtering when search is blank")
    void shouldReturnOrdersWhenSearchIsBlank() {
      List<Order> result = orderRepository.findAll(OrderSpecifications.matchesSearch("   "));

      assertThat(result)
          .extracting(Order::getOrderNumber)
          .contains("SPEC-TEST-001", "SPEC-TEST-002");
    }

    @Test
    @DisplayName("Should return no matching test orders when the phrase does not match")
    void shouldReturnNoMatchingOrders() {
      List<Order> result =
          orderRepository.findAll(OrderSpecifications.matchesSearch("NO-SUCH-ORDER-XYZ"));

      assertThat(result).extracting(Order::getOrderNumber).isEmpty();
    }
  }

  @Nested
  @DisplayName("Combined filtering")
  class CombinedFiltering {

    @Test
    @DisplayName("Should apply status and search filters together")
    void shouldApplyStatusAndSearchTogether() {
      List<Order> result =
          orderRepository.findAll(
              OrderSpecifications.hasStatus(OrderStatus.SHIPPED)
                  .and(OrderSpecifications.matchesSearch("Anna")));

      assertThat(result).extracting(Order::getOrderNumber).containsExactly("SPEC-TEST-002");
    }

    @Test
    @DisplayName("Should return no results when status and search do not match the same order")
    void shouldReturnNoResultsWhenFiltersDoNotMatchSameOrder() {
      List<Order> result =
          orderRepository.findAll(
              OrderSpecifications.hasStatus(OrderStatus.NEW)
                  .and(OrderSpecifications.matchesSearch("Anna")));

      assertThat(result).extracting(Order::getOrderNumber).isEmpty();
    }
  }
}
