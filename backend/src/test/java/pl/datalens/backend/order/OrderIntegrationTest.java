package pl.datalens.backend.order;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@DisplayName("Order integration tests")
class OrderIntegrationTest {

  @Autowired private MockMvc mockMvc;

  @Autowired private JdbcTemplate jdbcTemplate;

  @BeforeEach
  void setUp() {
    insertOrder("IT-TEST-001", "Jan Integration", "NEW", "100.00");

    insertOrder("IT-TEST-002", "Anna Integration", "SHIPPED", "250.00");
  }

  @Test
  @DisplayName("Should return matching orders from PostgreSQL through the API")
  void shouldReturnMatchingOrdersFromDatabase() throws Exception {
    mockMvc
        .perform(
            get("/api/orders")
                .param("status", "SHIPPED")
                .param("search", "IT-TEST-002")
                .param("page", "0")
                .param("size", "20"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content.length()").value(1))
        .andExpect(jsonPath("$.content[0].orderNumber").value("IT-TEST-002"))
        .andExpect(jsonPath("$.content[0].status").value("SHIPPED"))
        .andExpect(jsonPath("$.content[0].totalAmount").value(250.00));
  }

  @Test
  @DisplayName("Should return an empty page when no order matches the search")
  void shouldReturnEmptyPageWhenNoOrderMatches() throws Exception {
    mockMvc
        .perform(
            get("/api/orders")
                .param("search", "IT-TEST-NOT-EXISTING")
                .param("page", "0")
                .param("size", "20"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content").isArray())
        .andExpect(jsonPath("$.content.length()").value(0))
        .andExpect(jsonPath("$.totalElements").value(0));
  }

  private void insertOrder(
      String orderNumber, String customerName, String status, String totalAmount) {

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
        orderNumber,
        customerName,
        orderNumber.toLowerCase() + "@example.com",
        "Przykładowe produkty",
        status,
        new BigDecimal(totalAmount),
        "PLN",
        1);
  }
}
