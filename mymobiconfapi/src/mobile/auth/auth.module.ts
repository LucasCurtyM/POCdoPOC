import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { Module } from '@nestjs/common';
import { ParticipanteModule } from '../../mobile/participante/participante.module';
import { CryptoService } from '../../core/modules/crypto/crypto.service';
import { ParticipanteJwtStrategy } from '../../core/auth/participante-jwt.strategy';
import { EmailService } from 'src/core/modules/nodemailer/mailer.service';
import { TokenRecuperacaoSenha } from 'src/core/entities/recuperacao/token-recuperacao-senha.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ParticipanteDados } from 'src/core/entities/participante/participante-dados.entity';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { ParticipanteAcoesCategoria } from 'src/core/entities/gamificacao/participante-acoes-categoria.entity';
import { MissaoCategoria } from 'src/core/entities/gamificacao/missao-categoria.entity';

@Module({
  imports: [
    ParticipanteModule,
    TypeOrmModule.forFeature([
      TokenRecuperacaoSenha,
      ParticipanteDados,
      Participante,
      ParticipanteAcoesCategoria,
      MissaoCategoria,
    ]),
  ],
  providers: [
    AuthService,
    CryptoService,
    ParticipanteJwtStrategy,
    EmailService,
  ],
  exports: [AuthService],
  controllers: [AuthController],
})
export class AuthModule {}
