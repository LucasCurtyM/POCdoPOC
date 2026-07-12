import { Module } from '@nestjs/common';
import { OperacionalService } from './operacional.service';
import { OperacionalController } from './operacional.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MissaoCategoria } from 'src/core/entities/gamificacao/missao-categoria.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { MissaoParticipante } from 'src/core/entities/gamificacao/missao-participante.entity';
import { ParticipanteAcoesCategoria } from 'src/core/entities/gamificacao/participante-acoes-categoria.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { QrCodeConfirmacaoPresenca } from 'src/core/entities/qrcode/qrcode_confirmacao_presenca';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { ClienteOrganizadoresRoles } from 'src/core/entities/cliente/cliente-organizadores-roles.entity';
import { EventoComentarios } from 'src/core/entities/evento/evento-comentarios.entity';
import { EventoPatrocinadores } from 'src/core/entities/evento/evento-patrocinadores.entity';
import { S3Service } from 'src/core/modules/aws_image/aws_image.service';
import { EventoImagens } from 'src/core/entities/evento/evento-imagens.entity';
import { EventoPatrocinadoresImagem } from 'src/core/entities/evento/evento-patrocinadores-imagem.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MissaoCategoria,
      Evento,
      MissaoParticipante,
      ParticipanteAcoesCategoria,
      Atividade,
      QrCodeConfirmacaoPresenca,
      Participante,
      ClienteOrganizadores,
      ClienteOrganizadoresRoles,
      EventoComentarios,
      EventoPatrocinadores,
      EventoImagens,
      EventoPatrocinadoresImagem,
    ]),
  ],
  controllers: [OperacionalController],
  providers: [OperacionalService, CryptoService, S3Service],
})
export class OperacionalModule {}
