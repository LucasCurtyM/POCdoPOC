import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { Module } from '@nestjs/common';
import { ParticipanteModule } from '../../mobile/participante/participante.module';
import { CryptoService } from '../../core/modules/crypto/crypto.service';
import { ParticipanteJwtStrategy } from '../../core/auth/participante-jwt.strategy';
import { OrganizadorJwtStrategy } from '../../core/auth/cliente-jwt.strategy';
import { OrganizadoresModule } from '../organizadores/organizadores.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TokenRecuperacaoSenhaOrganizador } from 'src/core/entities/recuperacao/token-recuperacao-senha-organizador.entity';
import { ClienteOrganizadores } from "src/core/entities/cliente/cliente-organizadores.entity";
import { EmailService } from 'src/core/modules/nodemailer/mailer.service';

@Module({
  imports: [
    ParticipanteModule,
    OrganizadoresModule,
    TypeOrmModule.forFeature([
      TokenRecuperacaoSenhaOrganizador,
      ClienteOrganizadores,
    ]),
  ],
  providers: [
    AuthService,
    CryptoService,
    OrganizadorJwtStrategy,
    ParticipanteJwtStrategy,
    EmailService,
  ],
  exports: [AuthService],
  controllers: [AuthController],
})
export class AuthModule {}
