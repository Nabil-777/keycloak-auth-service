import { Controller, Post, Body, ValidationPipe } from '@nestjs/common';
import { KeycloakService } from '../keycloak/keycloak.service';
import { LoginDto } from '../dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly keycloakService: KeycloakService) {}

  @Post('login')
  async login(@Body(ValidationPipe) loginDto: LoginDto) {
    return await this.keycloakService.loginUser(
      loginDto.username,
      loginDto.password,
    );
  }
}
