package pl.datalens.backend;

import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class DatabaseConnectionCheck implements CommandLineRunner {

  private final JdbcTemplate jdbcTemplate;

  public DatabaseConnectionCheck(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  @Override
  public void run(String... args) {
    String databaseVersion = jdbcTemplate.queryForObject("SELECT version()", String.class);

    System.out.println("Connected to database: " + databaseVersion);
  }
}
