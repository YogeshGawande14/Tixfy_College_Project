# Tixify

A college ticket/booking management project built with a **Spring Boot** backend and MySQL database.

## Repository Structure

```text
Tixify/
├── backend/     # Spring Boot (Java 21, Maven) backend service
├── postman/     # Postman collections for API testing
└── .gitignore   # Git ignore rules for build outputs and IDE files
```

## Backend Tech Stack

- **Java 21**
- **Spring Boot 4.0.3** (`spring-boot-starter-webmvc`, `spring-boot-starter-data-jpa`, `spring-boot-starter-mail`)
- **MySQL** (`mysql-connector-j`)
- **Apache PDFBox 3.0.8** (PDF generation)
- **ZXing 3.5.4** (QR/barcode generation)
- **Lombok 1.18.44**

## Running the Backend

1. Ensure MySQL is running and configured in `backend/src/main/resources/application.properties`.
2. From the `backend/` directory, run:

```bash
./mvnw spring-boot:run
```

On Windows PowerShell/CMD:

```cmd
mvnw.cmd spring-boot:run
```
