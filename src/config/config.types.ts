export interface AppConfig {
  keycloak: {
    baseUrl: string;
    realm: string;
    adminClientId: string;
    adminClientSecret: string;
    loginClientId: string;
    loginClientSecret: string;
  };
}
