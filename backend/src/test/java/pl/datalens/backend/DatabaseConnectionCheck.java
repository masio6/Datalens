package pl.datalens.backend;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

@SpringBootTest
class DatabaseConnectionCheck {

  @Autowired private JdbcTemplate jdbcTemplate;

  @Test
  void shouldConnectToPostgresDatabase() {
    String version = jdbcTemplate.queryForObject("SELECT version()", String.class);

    assertThat(version).contains("PostgreSQL");
  }
}
