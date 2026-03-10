# Keycloak Integration - Testing Guide

## Prerequisites

✅ Make sure you've completed the Keycloak setup:
1. Keycloak running on `http://localhost:8080`
2. Realm `demo-nest` created
3. Client `nest-api` with Service Account Roles enabled
4. Service account has `manage-users`, `view-users`, `query-users` roles from `realm-management`
5. NestJS app running on `http://localhost:3000`

---

## Available Endpoints

### User Management (Admin Operations)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/keycloak/users` | Create a new user |
| PUT | `/keycloak/users/:id` | Update an existing user |
| POST | `/keycloak/users/:id/verify-email` | Send verification email |
| POST | `/keycloak/users/:id/reset-password` | Send password reset email |
| GET | `/keycloak/test-token` | Test admin token |

### Authentication (User Operations)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/login` | Login user and get access token |

### Protected Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/profile` | Get user profile (requires auth) |

---

## Testing Steps

### 1. Test Admin Token

```powershell
curl.exe http://localhost:3000/keycloak/test-token
```

**Expected Response:**
```json
{
  "token": "Admin token received: ✓",
  "length": 1234
}
```

---

### 2. Create a Test User

```powershell
curl.exe -X POST http://localhost:3000/keycloak/users `
  -H "Content-Type: application/json" `
  -d '{\"username\":\"testuser1\",\"firstName\":\"Test\",\"lastName\":\"User\",\"password\":\"TestPass123\",\"enabled\":true}'
```

**Expected Response:**
```json
{}
```
(Keycloak returns empty response on success, but you'll see success log in console)

**Verify in Keycloak:**
- Go to Keycloak Admin → Users → You should see `testuser1`
- Note the User ID (e.g., `abc123-def456-ghi789`)

---

### 3. Update User

Replace `USER_ID` with the actual ID from Keycloak:

```powershell
curl.exe -X PUT http://localhost:3000/keycloak/users/USER_ID `
  -H "Content-Type: application/json" `
  -d '{\"firstName\":\"Updated\",\"lastName\":\"Name\",\"enabled\":true}'
```

**Expected Response:**
```json
{
  "message": "User updated successfully"
}
```

**Verify in Keycloak:**
- Refresh user list → Name should be changed to "Updated Name"

---

### 4. Send Verification Email

**Note:** This requires SMTP configuration in Keycloak. If not configured, you'll get an error.

```powershell
curl.exe -X POST http://localhost:3000/keycloak/users/USER_ID/verify-email
```

**Expected Response:**
```json
{
  "message": "Verification email sent"
}
```

**To configure SMTP in Keycloak:**
1. Realm Settings → Email tab
2. Add SMTP server details (Gmail, SendGrid, etc.)
3. Test connection

---

### 5. Send Password Reset Email

```powershell
curl.exe -X POST http://localhost:3000/keycloak/users/USER_ID/reset-password
```

**Expected Response:**
```json
{
  "message": "Reset password email sent"
}
```

---

### 6. User Login (Get Access Token)

Login with the test user you created:

```powershell
curl.exe -X POST http://localhost:3000/auth/login `
  -H "Content-Type: application/json" `
  -d '{\"username\":\"testuser1\",\"password\":\"TestPass123\"}'
```

**Expected Response:**
```json
{
  "access_token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expires_in": 300,
  "refresh_expires_in": 1800
}
```

**Save the `access_token`** - you'll need it for the next step!

---

### 7. Access Protected Route

Replace `YOUR_ACCESS_TOKEN` with the token from step 6:

```powershell
curl.exe http://localhost:3000/profile `
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response:**
```json
{
  "message": "This is a protected route",
  "user": {
    "sub": "abc123-def456-ghi789",
    "email_verified": true,
    "name": "Test User",
    "preferred_username": "testuser1",
    "given_name": "Test",
    "family_name": "User",
    "email": "testuser1@example.com"
  }
}
```

---

### 8. Test Invalid Token (Should Fail)

```powershell
curl.exe http://localhost:3000/profile `
  -H "Authorization: Bearer invalid_token"
```

**Expected Response:**
```json
{
  "statusCode": 401,
  "message": "Invalid or expired token",
  "error": "Unauthorized"
}
```

---

### 9. Test Missing Token (Should Fail)

```powershell
curl.exe http://localhost:3000/profile
```

**Expected Response:**
```json
{
  "statusCode": 401,
  "message": "Missing or invalid authorization header",
  "error": "Unauthorized"
}
```

---

## Testing with Postman/Insomnia

### Collection Setup

**Base URL:** `http://localhost:3000`

### 1. Create User
- Method: POST
- URL: `/keycloak/users`
- Body (JSON):
```json
{
  "username": "testuser2",
  "firstName": "Jane",
  "lastName": "Doe",
  "password": "SecurePass456",
  "enabled": true
}
```

### 2. Update User
- Method: PUT
- URL: `/keycloak/users/{{userId}}`
- Body (JSON):
```json
{
  "firstName": "Janet",
  "enabled": false
}
```

### 3. Login
- Method: POST
- URL: `/auth/login`
- Body (JSON):
```json
{
  "username": "testuser1",
  "password": "TestPass123"
}
```
- Save `access_token` to environment variable

### 4. Get Profile (Protected)
- Method: GET
- URL: `/profile`
- Headers:
  - `Authorization: Bearer {{access_token}}`

---

## Common Errors & Solutions

### ❌ "HTTP 403 Forbidden" when creating user

**Problem:** Service account doesn't have permission

**Solution:**
1. Keycloak → Clients → nest-api → Service account roles
2. Click "Assign role" → Filter by clients → realm-management
3. Assign: `manage-users`, `view-users`, `query-users`

---

### ❌ "Failed to authenticate with Keycloak admin"

**Problem:** Wrong client credentials

**Solution:**
1. Check `.env` file - verify `KEYCLOAK_ADMIN_CLIENT_SECRET` matches Keycloak
2. Keycloak → Clients → nest-api → Credentials → Copy secret
3. Update `.env` and restart app

---

### ❌ "Invalid credentials" on login

**Problem:** User doesn't exist or wrong password

**Solution:**
1. Create user first using `/keycloak/users`
2. Verify user exists in Keycloak Admin
3. Make sure password is correct (case-sensitive)
4. Check user is enabled in Keycloak

---

### ❌ "Invalid or expired token" on protected route

**Problem:** Token expired or invalid

**Solution:**
1. Login again to get fresh token
2. Tokens expire after 5 minutes by default
3. Copy the full token (very long string)
4. Make sure "Bearer " prefix is included in header

---

### ❌ Email actions fail

**Problem:** SMTP not configured

**Solution:**
1. Keycloak Admin → Realm Settings → Email
2. Configure SMTP settings (Gmail example):
   - Host: `smtp.gmail.com`
   - Port: `587`
   - From: `your-email@gmail.com`
   - Username: `your-email@gmail.com`
   - Password: App password (not regular password)
   - Enable StartTLS: ON
3. Test connection
4. Try sending email again

---

## Integration Testing Workflow

### Full User Lifecycle Test

1. **Create user** → POST `/keycloak/users`
2. **Get userId** from Keycloak Admin Console
3. **Update user** → PUT `/keycloak/users/:id`
4. **Send verification** → POST `/keycloak/users/:id/verify-email`
5. **Login user** → POST `/auth/login` (save token)
6. **Access protected route** → GET `/profile` (with token)
7. **Wait for token to expire** (5 min)
8. **Try protected route again** → Should get 401
9. **Send password reset** → POST `/keycloak/users/:id/reset-password`

---

## PowerShell Testing Script

Save this as `test-keycloak.ps1`:

```powershell
# Variables
$BASE_URL = "http://localhost:3000"
$USERNAME = "testuser$(Get-Random -Maximum 9999)"
$PASSWORD = "TestPass123"

Write-Host "1. Testing admin token..." -ForegroundColor Cyan
curl.exe "$BASE_URL/keycloak/test-token"

Write-Host "`n2. Creating user: $USERNAME" -ForegroundColor Cyan
curl.exe -X POST "$BASE_URL/keycloak/users" `
  -H "Content-Type: application/json" `
  -d "{`"username`":`"$USERNAME`",`"firstName`":`"Test`",`"lastName`":`"User`",`"password`":`"$PASSWORD`",`"enabled`":true}"

Write-Host "`n3. Logging in as $USERNAME..." -ForegroundColor Cyan
$response = curl.exe -X POST "$BASE_URL/auth/login" `
  -H "Content-Type: application/json" `
  -d "{`"username`":`"$USERNAME`",`"password`":`"$PASSWORD`"}" | ConvertFrom-Json

$TOKEN = $response.access_token
Write-Host "Token received: $($TOKEN.Substring(0,50))..." -ForegroundColor Green

Write-Host "`n4. Accessing protected route..." -ForegroundColor Cyan
curl.exe "$BASE_URL/profile" -H "Authorization: Bearer $TOKEN"

Write-Host "`n5. Testing with invalid token..." -ForegroundColor Cyan
curl.exe "$BASE_URL/profile" -H "Authorization: Bearer invalid_token"

Write-Host "`nAll tests completed!" -ForegroundColor Green
```

Run with: `.\test-keycloak.ps1`

---

## Next Steps

✅ **You've completed:**
- User management (create, update)
- Email actions (verify, reset password)
- User login (password grant)
- Protected routes with auth guard

🚀 **What to explore next:**
1. **Roles & Permissions** - Assign roles to users, check roles in guard
2. **Refresh Token** - Implement token refresh endpoint
3. **Social Login** - Configure Google/Facebook login in Keycloak
4. **Frontend Integration** - Build React/Angular app that uses these APIs
5. **Token Introspection** - Alternative token validation method
6. **Logout** - Implement logout endpoint

---

## API Summary Cheat Sheet

```bash
# Admin Operations (No Auth Required - uses admin client)
POST   /keycloak/users                        # Create user
PUT    /keycloak/users/:id                    # Update user
POST   /keycloak/users/:id/verify-email      # Send verify email
POST   /keycloak/users/:id/reset-password    # Send reset email
GET    /keycloak/test-token                   # Test admin token

# User Authentication
POST   /auth/login                            # Get access token

# Protected Routes (Requires Bearer Token)
GET    /profile                               # Get user info
```

**Remember:** 
- Admin endpoints use service account (configured in `.env`)
- User endpoints require `Authorization: Bearer <token>` header
- Tokens expire after 5 minutes (configurable in Keycloak)
- Always create users before trying to login

---

Good luck testing! 🎉
