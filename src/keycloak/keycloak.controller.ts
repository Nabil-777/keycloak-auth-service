import { Body, Controller, Get, Post, Put, Param, ValidationPipe } from '@nestjs/common';
import { KeycloakService } from './keycloak.service';
import { NewUserDto } from '../dto/new-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';



@Controller('keycloak')
export class KeycloakController {
  constructor(private readonly keycloakService: KeycloakService) {}

  @Get('test-token')
  async testToken() {
    return await this.keycloakService.testAdminToken();
  }

  @Post('users')
  async createUser(@Body(ValidationPipe) userData: NewUserDto) {
    return await this.keycloakService.createUser(userData);
  }

  @Put('users/:id')
  async updateUser(
    @Param('id') userId: string,
    @Body(ValidationPipe) updateData: UpdateUserDto,
  ) {
    await this.keycloakService.updateUser(userId, updateData);
    return { message: 'User updated successfully' };
  }

  @Post('users/:id/verify-email')
  async sendVerificationEmail(@Param('id') userId: string) {
    await this.keycloakService.sendVerificationEmail(userId);
    return { message: 'Verification email sent' };
  }

  @Post('users/:id/reset-password')
  async sendResetPasswordEmail(@Param('id') userId: string) {
    await this.keycloakService.sendResetPasswordEmail(userId);
    return { message: 'Reset password email sent' };
  }
}

