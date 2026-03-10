# Auth Flow Guide (Frontend + Backend + Keycloak)

This guide explains the two common ways to implement authentication when you have:
- Frontend client
- NestJS backend
- Keycloak

## TL;DR Recommendation

For most modern SPAs (React/Vue/Angular):
- Frontend should authenticate **directly with Keycloak** using **Authorization Code + PKCE**.
- Frontend sends access token to backend on API calls.
- Backend validates the token and authorizes access.

Use backend-mediated login only when you intentionally adopt a **BFF + session cookie** architecture.

---

## Option A (Recommended): Frontend ↔ Keycloak directly

### Flow summary
1. User clicks login in frontend.
2. Frontend redirects to Keycloak login page.
3. User enters credentials in Keycloak (not in your backend).
4. Keycloak returns auth code, frontend exchanges for tokens (PKCE).
5. Frontend calls backend APIs with `Authorization: Bearer <access_token>`.
6. Backend validates token and serves protected resources.

### Sequence diagram

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant FE as Frontend (SPA)
    participant KC as Keycloak
    participant BE as NestJS API

    U->>FE: Open app and click Login
    FE->>KC: Redirect to authorize endpoint (PKCE)
    U->>KC: Enter username/password
    KC-->>FE: Redirect back with authorization code
    FE->>KC: Exchange code for tokens (PKCE verifier)
    KC-->>FE: access_token + refresh_token
    FE->>BE: GET /profile (Bearer access_token)
    BE->>KC: Validate token (JWKS or introspection/userinfo)
    KC-->>BE: Token valid + claims
    BE-->>FE: Protected data
```

### Pros
- No user password passes through your backend.
- Standard OIDC pattern for browser clients.
- Scales well for multiple frontends.

### Cons
- Tokens are present in browser runtime (mitigate with short TTL + secure storage strategy).

---

## Option B: Frontend → Backend → Keycloak (BFF style)

### Flow summary
1. Frontend sends credentials to backend login endpoint.
2. Backend calls Keycloak token endpoint as confidential client.
3. Backend stores tokens server-side and returns secure session cookie.
4. Frontend uses cookie to call backend.
5. Backend uses stored tokens / session to access protected APIs.

### Sequence diagram

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant FE as Frontend
    participant BE as Backend (BFF)
    participant KC as Keycloak

    U->>FE: Enter username/password
    FE->>BE: POST /auth/login (credentials)
    BE->>KC: Token request
    KC-->>BE: access_token + refresh_token
    BE-->>FE: Set HttpOnly Secure session cookie
    FE->>BE: GET /profile (cookie attached)
    BE->>KC: Validate/refresh token as needed
    KC-->>BE: User claims / active token
    BE-->>FE: Protected data
```

### Pros
- Tokens not exposed to frontend JavaScript when implemented correctly.
- Strong control over sessions, rotation, revocation.

### Cons
- Backend complexity is higher (session store, refresh handling, CSRF protections).
- Credentials pass through backend (you must harden handling/logging).

---

## What fits your current project

Given your existing Nest endpoints (`/auth/login`) and Keycloak admin integration:

- For learning/demo: your current `POST /auth/login` is fine.
- For production SPA default: prefer Option A (OIDC Code + PKCE in frontend).
- Keep backend focused on:
  - token validation guard (`KeycloakAuthGuard`)
  - business APIs
  - admin actions (`/keycloak/users/...`)

---

## Minimal production checklist

- Use Authorization Code + PKCE for browser clients.
- Avoid password grant in production unless you have a strict legacy reason.
- Keep access tokens short-lived.
- Enable refresh token rotation.
- Enforce HTTPS everywhere.
- Validate issuer, audience, expiry, and signature on backend.
- Apply role/permission checks in backend routes.

---

## Practical decision matrix

- Choose **Option A** if:
  - You have SPA + API architecture.
  - You want standards-based OIDC with lower backend auth complexity.

- Choose **Option B** if:
  - You need strict token isolation from browser JS.
  - You are ready to operate a BFF/session architecture.

---

## Notes on your current implementation

Your current code already supports:
- Admin flows (create/update users, email actions) via Keycloak Admin API.
- User login endpoint via password grant (`/auth/login`).
- Protected API route (`/profile`) with token validation via Keycloak `userinfo`.

If you want, the next step is to migrate frontend login to Authorization Code + PKCE and keep backend as pure resource server + admin API.
