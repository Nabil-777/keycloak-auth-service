// src/config/configuration.ts
export default () => ({
  keycloak: {
    baseUrl: process.env.KEYCLOAK_BASE_URL,
    realm: process.env.KEYCLOAK_REALM,
    adminClientId: process.env.KEYCLOAK_ADMIN_CLIENT_ID,
    adminClientSecret: process.env.KEYCLOAK_ADMIN_CLIENT_SECRET,
    loginClientId: process.env.KEYCLOAK_LOGIN_CLIENT_ID,
    loginClientSecret: process.env.KEYCLOAK_LOGIN_CLIENT_SECRET,
  },
});
