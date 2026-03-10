import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { KeycloakAuthGuard } from '../auth/keycloak-auth.guard';

@Controller('profile')
export class ProfileController {
  @Get()
  @UseGuards(KeycloakAuthGuard)
  getProfile(@Request() req) {
    return {
      message: 'This is a protected route',
      user: req.user,
    };
  }
}
