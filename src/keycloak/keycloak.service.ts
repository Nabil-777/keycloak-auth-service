import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { NewUserDto } from '../dto/new-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';

@Injectable()
export class KeycloakService {
  private readonly logger = new Logger(KeycloakService.name);
  
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  private get keycloakConfig() {
    return this.configService.get('keycloak');
  }

  private get adminTokenUrl() {
    return `${this.keycloakConfig.baseUrl}/realms/${this.keycloakConfig.realm}/protocol/openid-connect/token`;
  }

  /**
   * Get admin access token (client_credentials grant)
   */
  private async getAdminToken(): Promise<string> {
    const config = this.keycloakConfig;
    
    const data = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: config.adminClientId,
      client_secret: config.adminClientSecret,
    });

    try {
      const response = await firstValueFrom(
        this.httpService.post(this.adminTokenUrl, data, {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }),
      );
      
      return response.data.access_token;
    } catch (error) {
      this.logger.error('Failed to get admin token', error);
      throw new Error('Failed to authenticate with Keycloak admin');
    }
  }
  async testAdminToken() {
  const token = await this.getAdminToken();
  return { token: `Admin token received: ${token ? '✓' : '✗'}`, length: token?.length };

  }
async createUser(userData: NewUserDto): Promise<any> {
  const token = await this.getAdminToken();
  const config = this.keycloakConfig;
  
  const keycloakUser = {
    username: userData.username,
    firstName: userData.firstName,
    lastName: userData.lastName,
    email: `${userData.username}@example.com`,  // Keycloak requires email
    enabled: true,
    emailVerified: true,
    credentials: [
      {
        type: 'password',
        value: userData.password,
        temporary: false,
      },
    ],
  };

  const createUserUrl = `${config.baseUrl}/admin/realms/${config.realm}/users`;

  try {
    const response = await firstValueFrom(
      this.httpService.post(createUserUrl, keycloakUser, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }),
    );
    
    this.logger.log(`User created: ${userData.username}`);
    return response.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      this.logger.error('Create user failed:', error.response?.status, error.response?.data);
      this.logger.error('Full error:', error.message);
    } else {
      this.logger.error('Create user failed:', error);
    }
    throw new Error(`Failed to create user: ${userData.username}`);
  }
}

  /**
   * Update an existing user
   */
  async updateUser(userId: string, updateData: UpdateUserDto): Promise<void> {
    const token = await this.getAdminToken();
    const config = this.keycloakConfig;
    
    const updateUserUrl = `${config.baseUrl}/admin/realms/${config.realm}/users/${userId}`;

    try {
      await firstValueFrom(
        this.httpService.put(updateUserUrl, updateData, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }),
      );
      
      this.logger.log(`User updated: ${userId}`);
    } catch (error) {
      if (error instanceof AxiosError) {
        this.logger.error('Update user failed:', error.response?.status, error.response?.data);
      }
      throw new Error(`Failed to update user: ${userId}`);
    }
  }

  /**
   * Send verification email to user
   */
  async sendVerificationEmail(userId: string): Promise<void> {
    const token = await this.getAdminToken();
    const config = this.keycloakConfig;
    
    const url = `${config.baseUrl}/admin/realms/${config.realm}/users/${userId}/send-verify-email`;

    try {
      await firstValueFrom(
        this.httpService.put(url, {}, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      );
      
      this.logger.log(`Verification email sent to user: ${userId}`);
    } catch (error) {
      if (error instanceof AxiosError) {
        this.logger.error('Send verification email failed:', error.response?.status, error.response?.data);
      }
      throw new Error(`Failed to send verification email to user: ${userId}`);
    }
  }

  /**
   * Send reset password email to user
   */
  async sendResetPasswordEmail(userId: string): Promise<void> {
    const token = await this.getAdminToken();
    const config = this.keycloakConfig;
    
    const url = `${config.baseUrl}/admin/realms/${config.realm}/users/${userId}/execute-actions-email`;

    try {
      await firstValueFrom(
        this.httpService.put(url, ['UPDATE_PASSWORD'], {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }),
      );
      
      this.logger.log(`Reset password email sent to user: ${userId}`);
    } catch (error) {
      if (error instanceof AxiosError) {
        this.logger.error('Send reset password email failed:', error.response?.status, error.response?.data);
      }
      throw new Error(`Failed to send reset password email to user: ${userId}`);
    }
  }

  /**
   * Login user and get access token (password grant)
   */
  async loginUser(username: string, password: string): Promise<any> {
    const config = this.keycloakConfig;
    
    const data = new URLSearchParams({
      grant_type: 'password',
      client_id: config.loginClientId,
      client_secret: config.loginClientSecret,
      username,
      password,
    });

    try {
      const response = await firstValueFrom(
        this.httpService.post(this.adminTokenUrl, data, {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }),
      );
      
      this.logger.log(`User logged in: ${username}`);
      return {
        access_token: response.data.access_token,
        refresh_token: response.data.refresh_token,
        expires_in: response.data.expires_in,
        refresh_expires_in: response.data.refresh_expires_in,
      };
    } catch (error) {
      if (error instanceof AxiosError) {
        this.logger.error('Login failed:', error.response?.status, error.response?.data);
      }
      throw new Error('Invalid credentials');
    }
  }

  /**
   * Get user info from token (for auth guard validation)
   */
  async getUserInfo(accessToken: string): Promise<any> {
    const config = this.keycloakConfig;
    const url = `${config.baseUrl}/realms/${config.realm}/protocol/openid-connect/userinfo`;

    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );
      
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        this.logger.error('Get user info failed:', error.response?.status);
      }
      throw new Error('Invalid or expired token');
    }
  }    
}
