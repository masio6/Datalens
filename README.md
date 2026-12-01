# DataLens

**DataLens** to aplikacja full-stack do przeglądania, wyszukiwania i filtrowania zamówień. Projekt łączy frontend w Angularze, REST API w Spring Boot oraz bazę PostgreSQL. Usługi można uruchomić lokalnie za pomocą Docker Compose.
Projekt ma na celu zaprezentowanie płynnie działającej listy na sporej liczbie elementów.
## Funkcje

- lista zamówień pobierana z bazy PostgreSQL,
- filtrowanie zamówień według statusu,
- wyszukiwanie po numerze zamówienia i nazwie klienta,
- łączenie kilku kryteriów wyszukiwania,
- stronicowanie wyników,
- testy backendu obejmujące filtrowanie i obsługę API.
- testy frontendu

## Technologie

| Obszar | Technologie |
| --- | --- |
| Frontend | Angular, TypeScript, CSS |
| Backend | Java 25, Spring Boot, Spring Data JPA |
| Baza danych | PostgreSQL |
| Uruchamianie usług | Docker, Docker Compose |
| Budowanie backendu | Maven |
| Testy backendu | JUnit, Spring Boot Test, AssertJ |

## Jak działa aplikacja

```mermaid
flowchart LR
    Użytkownik --> Frontend["Frontend Angular"]
    Frontend --> API["REST API Spring Boot"]
    API --> Baza["PostgreSQL"]
```

Angular wysyła do API parametry, takie jak status, wyszukiwana fraza, numer strony i liczba wyników. Backend buduje zapytanie do PostgreSQL i zwraca pasującą stronę zamówień.

Filtrowanie i stronicowanie ograniczają liczbę wyników pobieranych i wyświetlanych jednocześnie. Przydatność tego podejścia przy dużych zbiorach danych zależy także od zapytań, indeksów i konfiguracji bazy.

## Struktura repozytorium

```text
datalens/
├── backend/       # API, logika aplikacji i testy
├── frontend/      # aplikacja Angular
├── database/      # skrypty inicjalizujące bazę
└── compose.yaml   # konfiguracja usług Docker Compose
```

## Uruchomienie przez Docker Compose

### Wymagania

- Git
- Docker Desktop z obsługą Docker Compose

### Start

Sklonuj repozytorium i przejdź do katalogu projektu:

```bash
git clone https://github.com/masio6/Datalens.git
cd Datalens
```

Uruchom aplikację:

```bash
docker compose up --build
```

Po uruchomieniu sprawdź adresy i porty usług w pliku `compose.yaml`. Jeśli konfiguracja wymaga zmiennych środowiskowych, przygotuj lokalny plik `.env` na podstawie wymaganych ustawień. **Nie dodawaj pliku `.env` z hasłami ani innymi sekretami do repozytorium.**

Zatrzymaj usługi:

```bash
docker compose down
```

Aby zatrzymać usługi i usunąć również dane bazy przechowywane w wolumenach:

```bash
docker compose down -v
```

> Polecenie `docker compose down -v` usuwa lokalne dane bazy.

## API

Przykładowe zapytanie do filtrowania zamówień:

```http
GET /api/orders?status=SHIPPED&search=Anna&page=0&size=20
```

Parametry `status`, `search`, `page` i `size` pozwalają filtrować wyniki i pobierać je stronami. Przykład odpowiada testom backendu.

## Testy i formatowanie backendu

Uruchom testy z katalogu `backend`:

```bash
cd backend
mvn test
```

Sformatuj kod Java przez Spotless:

```bash
mvn spotless:apply
```

Sprawdź formatowanie bez zmieniania plików:

```bash
mvn spotless:check
```

## Rozwój projektu

Projekt pokazuje integrację interfejsu Angular z backendem REST, filtrowanie danych w Spring Data JPA, współpracę z PostgreSQL oraz uruchamianie usług w kontenerach. Testy backendu sprawdzają między innymi filtrowanie po statusie i frazie wyszukiwania.

## Filmik Demonstracyjny

[Obejrzyj film z działania aplikacji](docs/Datalens_Demo.mp4)``

## Bezpieczeństwo

Nie commituj haseł, tokenów, prywatnych kluczy ani plików `.env`. Przed pierwszym `git push` sprawdź, czy takie dane nie znajdują się w zmianach:

```bash
git status
git diff --cached
```
