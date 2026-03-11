import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { KeycloakModule } from '../keycloak/keycloak.module';
import { KeycloakAuthGuard } from './keycloak-auth.guard';

@Module({
  imports: [KeycloakModule],
  controllers: [AuthController],
  providers: [KeycloakAuthGuard],
  exports: [KeycloakAuthGuard],
})
export class AuthModule {}
