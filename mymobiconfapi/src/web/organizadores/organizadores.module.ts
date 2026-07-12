import { Module } from '@nestjs/common';
import { OrganizadoresService } from './organizadores.service';
import { OrganizadoresController } from './organizadores.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Cliente } from 'src/core/entities/cliente/cliente.entity';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { ClienteOrganizadoresRoles } from 'src/core/entities/cliente/cliente-organizadores-roles.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Cliente,
      ClienteOrganizadores,
      ClienteOrganizadoresRoles,
    ]),
  ],
  controllers: [OrganizadoresController],
  providers: [OrganizadoresService, CryptoService],
  exports: [OrganizadoresService],
})
export class OrganizadoresModule {}
