import { BadRequestException, Injectable } from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { AtividadeComentarios } from '../../core/entities/atividade/atividade-comentarios.entity';
import { AtividadeComentarioRelevancia } from '../../core/entities/atividade/atividade-comentario-relevancia.entity';
import { CriarAtividadeComentarioDto } from './dto/criar-atividade-comentario.dto';
import { ParticipanteAcaoCategoriaEnum } from '../../core/enum/participante-acao-categoria.enum';
import { plainToInstance } from 'class-transformer';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { CriarEventoComentarioDto } from './dto/criar-evento-comentarios.dto';
import { EventoComentarios } from 'src/core/entities/evento/evento-comentarios.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { UpdateEventoComentarioDto } from './dto/atualizar-evento-comentarios.dto';

@Injectable()
export class ComentariosService {
  constructor(
    @InjectRepository(Atividade)
    private readonly atividadeRepository: Repository<Atividade>,
    @InjectRepository(AtividadeComentarios)
    private readonly atividadeComentariosRepository: Repository<AtividadeComentarios>,
    @InjectRepository(AtividadeComentarioRelevancia)
    private readonly atividadeComentarioRelevanciaRepository: Repository<AtividadeComentarioRelevancia>,
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(EventoComentarios)
    private readonly eventoComentariosRepository: Repository<EventoComentarios>,
    private readonly cryptoService: CryptoService,
    private readonly eventEmitter: EventEmitter2,
    private readonly appI18n: AppI18nService
  ) {}

  async criarComentarioAtividade(
    criarEventoComentarioDto: CriarAtividadeComentarioDto,
    participanteId: string,
    atividadeId: string
  ): Promise<string> {
    const atividade = await this.atividadeRepository.findOne({
      where: { id: atividadeId },
    });

    if (!atividade) {
      throw new BadRequestException(
        this.appI18n.t('mobile.COMENTARIOS.ATIVIDADE_NAO_ENCONTRADO')
      );
    }
    const novoComentario = {
      ...criarEventoComentarioDto,
      participanteId: participanteId,
      createdBy: participanteId,
      updatedBy: participanteId,
    };

    await this.atividadeComentariosRepository.save(novoComentario);

    this.eventEmitter.emit('acao.participante', {
      participanteId: participanteId,
      acaoCategoria: ParticipanteAcaoCategoriaEnum.ComentarAtividade,
      entidadeId: atividade.id,
      eventoId: atividade.eventoId,
    });

    return this.appI18n.t('mobile.COMENTARIOS.CRIADO_SUCESSO');
  }

  async avaliarComentarioAtividade(
    comentarioId: string,
    participanteId: string
  ): Promise<string> {
    const comentario = await this.atividadeComentariosRepository.findOne({
      where: { id: comentarioId },
      relations: ['atividade'],
    });

    if (!comentario) {
      throw new BadRequestException(
        this.appI18n.t('mobile.COMENTARIOS.NAO_EXISTE')
      );
    }

    const avaliacaoComentario =
      await this.atividadeComentarioRelevanciaRepository.findOne({
        where: { participanteId, comentarioId },
      });

    if (avaliacaoComentario) {
      await this.atividadeComentarioRelevanciaRepository.delete(
        avaliacaoComentario.id
      );

      this.eventEmitter.emit('acao.participante', {
        participanteId,
        acaoCategoria: ParticipanteAcaoCategoriaEnum.DislikeComentario,
        entidadeId: comentario.atividade.id,
        eventoId: comentario.atividade.eventoId,
      });

      return this.appI18n.t('mobile.COMENTARIOS.LIKE_REMOVIDO');
    }

    const novoLike = {
      comentarioId,
      participanteId,
      createdBy: participanteId,
      updatedBy: participanteId,
    };

    const comentarioCriado =
      await this.atividadeComentarioRelevanciaRepository.save(novoLike);

    this.eventEmitter.emit('acao.participante', {
      participanteId,
      acaoCategoria: ParticipanteAcaoCategoriaEnum.LikeComentario,
      entidadeId: comentario.atividade.id,
      eventoId: comentario.atividade.eventoId,
    });

    return this.appI18n.t('mobile.COMENTARIOS.LIKE_ADICIONADO');
  }

  async obtemComentariosParticipanteAtividade(
    atividadeId: string,
    participanteId: string,
    page: number = 1,
    limit: number = 10,
    order: 'ASC' | 'DESC' = 'DESC'
  ): Promise<{
    comentarios: AtividadeComentarios[];
    total: number;
    hasMore: boolean;
  }> {
    if (page < 1) {
      throw new BadRequestException(
        this.appI18n.t('mobile.COMENTARIOS.PAGINA_INVALIDA')
      );
    }

    if (limit < 1 || limit > 100) {
      throw new BadRequestException(
        this.appI18n.t('mobile.COMENTARIOS.LIMITE_INVALIDO')
      );
    }

    const atividade = await this.atividadeRepository.findOneBy({
      id: atividadeId,
    });
    if (!atividade) {
      throw new BadRequestException(
        this.appI18n.t('mobile.COMENTARIOS.ATIVIDADE_NAO_ENCONTRADA')
      );
    }

    const skip = (page - 1) * limit;

    const [comentarios, total] =
      await this.atividadeComentariosRepository.findAndCount({
        where: { atividadeId },
        relations: ['participante', 'participante.dados', 'likes'],
        order: { createdAt: order },
        skip,
        take: limit,
      });

    const comentariosComDonos = comentarios.map((comentario) => {
      return {
        ...comentario,
        isOwner: comentario.participante.id == participanteId,
        nomeParticipante: this.cryptoService.descriptografaMaoDupla(
          comentario.participante.dados.nome
        ),
        participante: undefined,
        likesCount: comentario.likes ? comentario.likes.length : 0,
        liked: comentario.likes
          ? comentario.likes.some(
              (like) => like.participanteId == participanteId
            )
          : false,
        likes: undefined,
      };
    });

    const comentariosLimpos = plainToInstance(
      AtividadeComentarios,
      comentariosComDonos
    );

    return {
      comentarios: comentariosLimpos as unknown as AtividadeComentarios[],
      total,
      hasMore: skip + limit < total,
    };
  }

  async criarComentarioEvento(
    criarEventoComentarioDto: CriarEventoComentarioDto,
    participanteId: string,
    eventoId: string
  ): Promise<EventoComentarios> {
    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId },
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('mobile.COMENTARIOS.EVENTO_NAO_ENCONTRADO')
      );
    }
    const novoComentario = {
      ...criarEventoComentarioDto,
      eventoId,
      participanteId: participanteId,
      createdBy: participanteId,
      updatedBy: participanteId,
    };

    const comentarioCriado =
      await this.eventoComentariosRepository.save(novoComentario);

    this.eventEmitter.emit('acao.participante', {
      participanteId: participanteId,
      acaoCategoria: ParticipanteAcaoCategoriaEnum.ComentarEvento,
      entidadeId: eventoId,
      eventoId: eventoId,
    });

    return comentarioCriado;
  }

  async atualizarComentarioEvento(
    id: string,
    updateEventoComentariosDto: UpdateEventoComentarioDto,
    updatedBy: string
  ): Promise<string> {
    const comentario = await this.eventoComentariosRepository.findOne({
      where: { id: id },
    });

    if (!comentario) {
      throw new BadRequestException(
        this.appI18n.t('mobile.COMENTARIOS.NAO_ENCONTRADO')
      );
    }
    const attComentario = {
      ...comentario,
      ...updateEventoComentariosDto,
      updatedBy: updatedBy,
    };

    await this.eventoComentariosRepository.save(attComentario);

    return this.appI18n.t('mobile.COMENTARIOS.EDITADO_SUCESSO');
  }

  async removerComentarioEvento(
    id: string,
    participanteId: string
  ): Promise<string> {
    const comentario = await this.eventoComentariosRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['evento'],
    });

    if (!comentario) {
      throw new BadRequestException(
        this.appI18n.t('mobile.COMENTARIOS.NAO_ENCONTRADO')
      );
    }

    await this.eventoComentariosRepository.softDelete(id);

    this.eventEmitter.emit('acao.participante', {
      participanteId: participanteId,
      acaoCategoria: ParticipanteAcaoCategoriaEnum.RemoverComentarioEvento,
      entidadeId: comentario.evento.id,
      eventoId: comentario.evento.id,
    });

    return this.appI18n.t('mobile.COMENTARIOS.EXCLUIDO_SUCESSO');
  }

  async listarComentariosEvento(
    participanteId: string,
    eventoId: string
  ): Promise<EventoComentarios[]> {
    const comentarios = await this.eventoComentariosRepository.find({
      where: { participanteId: participanteId, eventoId, deletedAt: null },
      order: { createdAt: 'DESC' },
    });

    return plainToInstance(EventoComentarios, comentarios);
  }
}
