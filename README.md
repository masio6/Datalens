# DataLens

DataLens to aplikacja full-stack do przeglądania, wyszukiwania i filtrowania zamówień. Projekt łączy frontend w Angularze, REST API w Spring Boot oraz bazę PostgreSQL. Usługi można uruchomić lokalnie za pomocą Docker Compose.

Głównym celem projektu jest wygodne i płynne przeglądanie długiej listy zamówień. Aplikacja obsługuje filtrowanie i stronicowanie, dzięki czemu użytkownik może zawęzić wyniki, a API zwraca wybraną stronę danych zamiast całej listy naraz. Ogranicza to ilość danych przesyłanych i wyświetlanych jednocześnie. Rzeczywistą wydajność przy dużym obciążeniu można ocenić na podstawie pomiarów.

## Funkcje

- pobieranie zamówień z PostgreSQL,
- filtrowanie zamówień według statusu,
- wyszukiwanie po numerze zamówienia i nazwie klienta,
- łączenie kryteriów wyszukiwania,
- stronicowanie wyników,
- testy backendu i frontendu.

## Technologie

| Obszar | Technologie |
| --- | --- |
| Frontend | Angular, TypeScript, CSS |
| Backend | Java 25, Spring Boot, Spring Data JPA |
| Baza danych | PostgreSQL |
| Uruchamianie usług | Docker, Docker Compose |
| Budowanie backendu | Maven |
| Testy backendu | JUnit, Spring Boot Test, AssertJ |
| Testy frontendu | Konfiguracja testowa projektu Angular |

## Jak działa aplikacja

```mermaid
flowchart LR
    Użytkownik --> Frontend["Frontend Angular"]
    Frontend --> API["REST API Spring Boot"]
    API --> Baza["PostgreSQL"]
```

Angular wysyła do API kryteria wyszukiwania oraz numer i rozmiar strony. Backend w Spring Boot tworzy zapytanie do PostgreSQL i zwraca pasujące zamówienia. Interfejs nie musi pobierać całej tabeli, aby pokazać użytkownikowi potrzebne wyniki.

Filtrowanie i stronicowanie wspierają płynne przeglądanie większych list. Ostateczna wydajność zależy również od zapytań, indeksów i konfiguracji bazy danych.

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

Po uruchomieniu sprawdź adresy i porty usług w pliku `compose.yaml`. Jeśli konfiguracja wymaga zmiennych środowiskowych, przygotuj lokalny plik `.env` zgodnie z wymaganiami projektu. Nie dodawaj do repozytorium pliku `.env` zawierającego hasła ani inne sekrety.

Aby zatrzymać usługi:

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

Parametry:

- `status` — filtruje zamówienia według statusu,
- `search` — wyszukuje zamówienia, np. po numerze lub nazwie klienta,
- `page` — wybiera numer strony wyników,
- `size` — określa liczbę wyników na stronie.

## Testy i formatowanie backendu

Uruchom testy backendu z katalogu `backend`:

```bash
cd backend
mvn test
```

Sformatuj kod Java za pomocą Spotless:

```bash
mvn spotless:apply
```

Sprawdź formatowanie bez zmieniania plików:

```bash
mvn spotless:check
```

## Film demonstracyjny

Dodaj nagranie działania aplikacji do `docs/Datalens_Demo.mp4`, a następnie udostępnij je tutaj:

[Obejrzyj film z działania aplikacji](docs/Datalens_Demo.mp4)

## Rozwój projektu

DataLens prezentuje integrację Angulara z backendem REST, filtrowanie danych za pomocą Spring Data JPA, współpracę z PostgreSQL oraz uruchamianie usług w kontenerach. Projekt zawiera testy backendu i frontendu.

## Bezpieczeństwo

Nie dodawaj do repozytorium haseł, tokenów, kluczy prywatnych ani plików `.env`. Przed wysłaniem zmian na GitHub sprawdź, co zostało dodane:

```bash
git status
git diff --cached
```
