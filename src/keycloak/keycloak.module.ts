import { Module } from '@nestjs/common';
import { KeycloakService } from './keycloak.service';
import { KeycloakController } from './keycloak.controller';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [HttpModule],  // for Axios HttpService
  controllers: [KeycloakController],
  providers: [KeycloakService],
  exports: [KeycloakService],  // other modules can use it
})
export class KeycloakModule {}
