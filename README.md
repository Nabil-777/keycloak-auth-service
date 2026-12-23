# Keycloak Auth & IAM Microservice (NestJS)

[![CI](https://github.com/Nabil-777/keycloak-auth-service/actions/workflows/ci.yml/badge.svg)](https://github.com/Nabil-777/keycloak-auth-service/actions/workflows/ci.yml)
[![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Keycloak](https://img.shields.io/badge/Keycloak-OIDC%20%2F%20OAuth2-4D4D4D?logo=keycloak&logoColor=white)](https://www.keycloak.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-00BABC.svg)](LICENSE)

Production-oriented **Identity & Access Management (IAM) service** built with **NestJS 11**, **TypeScript**, and **Keycloak**. It decouples user authentication, JWT guard enforcement, and programmatic Keycloak Admin REST user lifecycle management (provisioning, profile updates, email verification, and password reset triggers) behind clean validated DTOs and automated Jest unit/E2E tests.

---

## Architecture & OIDC Flow

```mermaid
sequenceDiagram
    autonumber
    participant Client as Client App
    participant API as NestJS IAM Service
    participant Guard as KeycloakAuthGuard
    participant KC as Keycloak Server (OIDC & Admin API)

    Note over Client,KC: 1. User Login & Protected Route Access
    Client->>API: POST /auth/login (username, password)
    API->>KC: Token Request (login client)
    KC-->>API: Access Token (JWT) + Refresh Token
    API-->>Client: 200 OK (JWT tokens)
    Client->>API: GET /profile (Authorization: Bearer JWT)
    API->>Guard: Validate signature, issuer & expiry
    Guard-->>API: Decoded user claims
    API-->>Client: 200 OK (Authenticated profile)

    Note over Client,KC: 2. Admin User Lifecycle Management
    Client->>API: POST /keycloak/users (Create / Update / Verify / Reset)
    API->>KC: Service Account client_credentials grant
    KC-->>API: Admin Access Token
    API->>KC: Admin REST API call (realm user lifecycle)
    KC-->>API: 201 / 204 Result
    API-->>Client: Structured JSON response
```

---

## Key Capabilities

- **Dual-Client Security Separation:** Uses a dedicated **login client** for user token issuance and an isolated **service-account admin client** (`client_credentials`) for Keycloak Admin REST API operations.
- **Custom Route Protection (`KeycloakAuthGuard`):** Guards protected endpoints (such as `GET /profile`) via Bearer JWT validation and injects authenticated claims into the request context.
- **User Lifecycle Automation:** Programmatically create users, update attributes, trigger verification emails, and initiate password reset actions without exposing Keycloak's Admin Console.
- **Strict Input Validation:** Enforces DTO validation with `class-validator` and `class-transformer` (`LoginDto`, `NewUserDto`, `UpdateUserDto`).
- **Typed Configuration:** Centralized environment config via `@nestjs/config` with strongly typed interfaces (`src/config/config.types.ts`).
- **Automated Testing:** Unit tests for controllers/services (`*.spec.ts`) and Supertest E2E suite (`test/app.e2e-spec.ts`).

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Service health check |
| `POST` | `/auth/login` | Public | Authenticate user credentials and return Keycloak OIDC tokens |
| `GET` | `/profile` | Bearer JWT | Return authenticated user profile claims via `KeycloakAuthGuard` |
| `GET` | `/keycloak/test-token` | Service Account | Verify Admin client `client_credentials` token acquisition |
| `POST` | `/keycloak/users` | Service Account | Provision a new user in the configured Keycloak realm |
| `PUT` | `/keycloak/users/:id` | Service Account | Update an existing Keycloak user's profile fields |
| `POST` | `/keycloak/users/:id/verify-email` | Service Account | Trigger Keycloak's email verification action |
| `POST` | `/keycloak/users/:id/reset-password` | Service Account | Trigger Keycloak's password reset email action |

---

## Project Structure

```text
src/
├── auth/                  # Login controller, module & KeycloakAuthGuard
├── config/                # Typed @nestjs/config loader & interfaces
├── dto/                   # Validated DTOs (login, new-user, update-user)
├── keycloak/              # Admin REST client service, controller & unit specs
├── profile/               # Protected user profile endpoint
├── app.module.ts          # Root module composition
└── main.ts                # NestJS bootstrap
test/
└── app.e2e-spec.ts        # Supertest end-to-end test suite
```

---

## Quick Start

### 1. Configure Environment

```bash
cp .env.example .env
# Fill in your Keycloak base URL, realm, and client credentials
```

### 2. Install & Run

```bash
pnpm install
pnpm run start:dev
```

### 3. Run Tests & Build

```bash
# Unit tests
pnpm test

# E2E tests
pnpm run test:e2e

# Production build
pnpm run build
```

---

## Deep-Dive Documentation

- [AUTH_FLOW_GUIDE.md](AUTH_FLOW_GUIDE.md) — End-to-end authentication & token flow walkthrough
- [KEYCLOAK_GUIDE.md](KEYCLOAK_GUIDE.md) — Realm, client, and service-account role setup in Keycloak
- [TESTING_GUIDE.md](TESTING_GUIDE.md) — Endpoint testing & SMTP verification setup

---

## License

MIT © [Nabil Baghoughi](https://github.com/Nabil-777)
