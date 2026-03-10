# Keycloak Guide for NestJS

## What is Keycloak?

Keycloak is an **Identity and Access Management (IAM)** solution that handles:
- User authentication (login/logout)
- User management (create, update, delete users)
- Authorization (roles, permissions)
- Single Sign-On (SSO)
- Social login (Google, Facebook, etc.)

Think of it as an **authentication server** so you don't have to build user management yourself.

---

## Key Concepts

### 1. **Realm**
- A **realm** is like a workspace or tenant in Keycloak
- Each realm manages its own set of users, clients, roles, etc.
- Example: `demo-nest` realm for your project
- Default realm: `master` (for Keycloak administration only)

### 2. **Client**
- A **client** is an application that wants to use Keycloak for authentication
- Your NestJS backend is a "client" to Keycloak
- Each client has:
  - **Client ID**: unique identifier (like a username)
  - **Client Secret**: password for the client (keep it secret!)

### 3. **Users**
- Real people who log in to your application
- Each user has credentials (username/password)
- Users belong to a realm

### 4. **Roles**
- Permissions assigned to users
- Examples: `admin`, `user`, `moderator`
- Used for authorization (what users can do)

---

## Understanding Client Types

### **Public Client**
- **No secret required**
- Cannot be trusted (runs in browser or mobile app)
- Examples: React app, Angular app, mobile apps
- User sees the code, so can't keep secrets safe

### **Confidential Client** (What we use)
- **Has a client secret**
- Can be trusted (runs on server)
- Examples: NestJS backend, Java backend, Python backend
- Code runs on server, secret stays safe

---

## Admin Client vs Login Client

### **Admin Client** (Service Account)

**Purpose:** Backend server operations, machine-to-machine communication

**Use cases:**
- Creating users programmatically
- Assigning roles to users
- Managing realm configuration
- Backend admin operations
- Scheduled jobs that need to interact with Keycloak

**Authentication Flow:**
```
Your NestJS API → Keycloak Admin API
(using client_id + client_secret)
```

**Example scenario:**
```typescript
// Your API endpoint creates a new user in Keycloak
POST /api/users
→ NestJS backend uses admin client
→ Calls Keycloak Admin API to create user
```

**Setup requirements:**
- Enable "Service Account" in client settings
- Assign admin roles (e.g., `manage-users`, `manage-realm`)

---

### **Login Client** (User Authentication)

**Purpose:** Authenticate real users (humans)

**Use cases:**
- User login with username/password
- User logout
- Password reset flows
- Token refresh for logged-in users
- OAuth2/OpenID Connect flows

**Authentication Flow:**
```
User enters credentials → Frontend sends to your API → 
Your API validates with Keycloak → Returns access token
```

**Example scenario:**
```typescript
// User logs in through your frontend
POST /api/auth/login
Body: { username: "john", password: "secret123" }
→ NestJS backend uses login client
→ Validates credentials with Keycloak
→ Returns JWT token to user
```

**Setup requirements:**
- Enable "Client authentication" 
- Configure redirect URIs
- Set up proper grant types (password, authorization_code, etc.)

---

## When Do You Need Both?

### ✅ **Use BOTH clients when:**

1. **Different security contexts**
   - Admin operations need higher privileges
   - User operations need lower privileges
   - Principle of least privilege

2. **Large production applications**
   - Separate audit trails
   - Different rate limits
   - Better security monitoring

3. **Multiple applications**
   - One admin client for your backend
   - Multiple login clients (web app, mobile app, etc.)

4. **Complex role management**
   - Admin client has realm management roles
   - Login client only handles user authentication

**Example architecture:**
```
Mobile App (login-client-mobile) ─┐
                                   ├→ Keycloak
Web App (login-client-web) ───────┤
                                   │
NestJS Backend (admin-client) ────┘
```

---

### ✅ **Use ONE client when:**

1. **Simple demos or tutorials** ✨ ← You are here
   - Less configuration to worry about
   - Easier to understand
   - Fewer secrets to manage

2. **Small internal tools**
   - Only you and your team use it
   - Simple user management

3. **Proof of concepts**
   - Quick prototyping
   - Testing Keycloak features

4. **Microservice with limited scope**
   - Only handles authentication, no admin operations
   - OR only handles admin operations, no user login

---

## Your Current Setup

```env
KEYCLOAK_BASE_URL=http://localhost:8080        # Keycloak server address
KEYCLOAK_REALM=demo-nest                       # Your realm name
KEYCLOAK_ADMIN_CLIENT_ID=nest-api              # Admin operations
KEYCLOAK_ADMIN_CLIENT_SECRET=7mXOPQM...        # Admin secret
KEYCLOAK_LOGIN_CLIENT_ID=nest-api              # User login (same client)
KEYCLOAK_LOGIN_CLIENT_SECRET=7mXOPQM...        # Same secret
```

You're using **one client for both purposes** - perfect for learning!

---

## Common Keycloak Flows

### 1. **User Login Flow**

```
1. User submits username/password to your API
2. Your NestJS backend → POST to Keycloak token endpoint
3. Keycloak validates credentials
4. Returns access_token + refresh_token
5. Your API sends token to user
6. User includes token in future requests (Authorization: Bearer <token>)
```

### 2. **Create User Flow (Admin)**

```
1. Admin calls your API: POST /api/users
2. Your NestJS backend → POST to Keycloak Admin API
3. Uses admin client credentials
4. Keycloak creates user
5. Returns user details
```

### 3. **Protected Route Flow**

```
1. User requests protected endpoint with token
2. Your API validates token with Keycloak
3. If valid → allow access
4. If invalid/expired → return 401 Unauthorized
```

---

## Essential Keycloak Endpoints

```bash
# Base URL
http://localhost:8080

# Get access token (user login)
POST /realms/{realm}/protocol/openid-connect/token
Body: grant_type=password&username=john&password=secret&client_id=nest-api&client_secret=xxx

# Get access token (service account)
POST /realms/{realm}/protocol/openid-connect/token
Body: grant_type=client_credentials&client_id=nest-api&client_secret=xxx

# Admin API - Create user
POST /admin/realms/{realm}/users
Headers: Authorization: Bearer <admin-token>

# Admin API - Get users
GET /admin/realms/{realm}/users
Headers: Authorization: Bearer <admin-token>

# Logout
POST /realms/{realm}/protocol/openid-connect/logout
```

---

## Token Types

### **Access Token**
- Short-lived (5-30 minutes typically)
- Used to access protected APIs
- Contains user info and roles
- JWT format

### **Refresh Token**
- Longer-lived (days to weeks)
- Used to get new access tokens
- Don't send with every request
- Store securely

### **ID Token**
- Contains user identity information
- Used in OpenID Connect
- Not for API authorization
- JWT format

---

## Best Practices

### ✅ **DO:**
- Use HTTPS in production (not http)
- Keep client secrets in .env files
- Use short-lived access tokens
- Implement token refresh logic
- Use different clients for different apps
- Enable 2FA for admin accounts

### ❌ **DON'T:**
- Commit .env files to git
- Use `master` realm for your apps (it's for Keycloak admin only)
- Share client secrets publicly
- Store tokens in localStorage (use httpOnly cookies)
- Use the same client secret in dev and production

---

## Quick Setup Checklist

- [x] Keycloak running on localhost:8080
- [x] Created a realm (demo-nest)
- [x] Created a client (nest-api)
- [x] Enabled "Client authentication"
- [x] Copied client secret to .env
- [ ] Create test users in Keycloak
- [ ] Test login flow
- [ ] Assign roles to users
- [ ] Implement role-based access control

---

## Troubleshooting

### "Invalid client credentials"
- Check client_id and client_secret match exactly
- Ensure "Client authentication" is enabled
- Verify realm name is correct

### "403 Forbidden" on admin operations
- Admin client needs service account roles
- Go to Client → Service accounts roles tab
- Add realm-management roles (manage-users, etc.)

### "User not found"
- Create users in Keycloak admin console
- Or use admin API to create users
- Make sure user is in the correct realm

### "Token expired"
- Implement refresh token logic
- Or log in again to get new token

---

## Next Steps

1. **Create test users** in Keycloak admin console
2. **Implement login endpoint** in NestJS
3. **Add JWT validation** middleware
4. **Create protected routes** that require authentication
5. **Implement role-based guards** (admin vs regular user)
6. **Add logout functionality**

---

## Useful Resources

- [Keycloak Documentation](https://www.keycloak.org/documentation)
- [Keycloak Admin REST API](https://www.keycloak.org/docs-api/latest/rest-api/index.html)
- [NestJS Authentication Guide](https://docs.nestjs.com/security/authentication)
- [OAuth 2.0 Flows Explained](https://auth0.com/docs/get-started/authentication-and-authorization-flow)

---

## Summary

**For your demo project:**
- You're using **one client** (`nest-api`) for simplicity ✅
- This handles both admin operations and user login
- When you build a real production app, consider splitting into:
  - 1 admin client (backend operations)
  - 1+ login clients (per frontend app)

**Remember:** Keycloak handles authentication so you don't have to build user management from scratch. Focus on your business logic! 🚀
