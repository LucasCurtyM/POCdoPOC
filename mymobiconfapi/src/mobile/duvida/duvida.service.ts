import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { Duvida } from '../../core/entities/duvida/duvida.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DuvidaRelevancia } from '../../core/entities/duvida/duvida_relevancia.entity';
import { CriarDuvidaDto } from './dto/criar-duvida.dto';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { plainToInstance } from 'class-transformer';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { GetDuvidasQueryParamsDTO } from './dto/duvida-query-dto';
import { ParticipanteAcaoCategoriaEnum } from 'src/core/enum/participante-acao-categoria.enum';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class DuvidaService {
  constructor(
    @InjectRepository(Duvida)
    private readonly duvidaRepository: Repository<Duvida>,
    @InjectRepository(DuvidaRelevancia)
    private readonly duvidaRelevanciaRepository: Repository<DuvidaRelevancia>,
    @InjectRepository(Atividade)
    private readonly atividadeRepository: Repository<Atividade>,
    private readonly eventEmitter: EventEmitter2,
    private readonly appI18n: AppI18nService
  ) { }

  async createDuvida(
    criarDuvidaDto: CriarDuvidaDto,
    idParticipante: string
  ): Promise<Duvida> {
    const atividade = await this.atividadeRepository.findOne({
      where: { id: criarDuvidaDto.atividadeId },
      relations: ['evento'],
    });

    if (!atividade) {
      throw new BadRequestException(
        this.appI18n.t('mobile.DUVIDA.ATIVIDADE_NAO_ENCONTRADA')
      );
    }
    if (!atividade.evento) {
      throw new BadRequestException(
        this.appI18n.t('mobile.DUVIDA.EVENTO_NAO_ENCONTRADO')
      );
    }

    const novaDuvida = {
      ...criarDuvidaDto,
      eventoId: atividade.evento.id,
      participanteId: idParticipante,
      createdBy: idParticipante,
      updatedBy: idParticipante,
    };

    const duvidaCriada = await this.duvidaRepository.save(novaDuvida);

    this.eventEmitter.emit('acao.participante', {
      participanteId: idParticipante,
      acaoCategoria: ParticipanteAcaoCategoriaEnum.PerguntarAtividade,
      entidadeId: atividade.id,
      eventoId: atividade.evento.id,
    });

    return duvidaCriada;
  }

  async like(idDuvida: string, idParticipante: string): Promise<string> {
    const like = await this.duvidaRelevanciaRepository.findOne({
      where: { duvidaId: idDuvida, participanteId: idParticipante },
    });

    if (like) {
      await this.duvidaRelevanciaRepository.delete(like.id);
      return this.appI18n.t('mobile.DUVIDA.LIKE_REMOVIDO');
    }

    const novoLike = {
      duvidaId: idDuvida,
      participanteId: idParticipante,
      createdBy: idParticipante,
      updatedBy: idParticipante,
    };
    await this.duvidaRelevanciaRepository.save(novoLike);
    return this.appI18n.t('mobile.DUVIDA.LIKE_ADICIONADO');}

  async findAllDuvidasByParticipante(
    getDuvidasDTO: GetDuvidasQueryParamsDTO,
    participanteId: string
  ): Promise<IPaginatedResult<Duvida>> {
    const { page = 1, limit = 10, order = 'DESC', atividadeId } = getDuvidasDTO;
    const skip = (page - 1) * limit;

    if (atividadeId) {
      const atividade = await this.atividadeRepository.findOneBy({
        id: atividadeId,
      });

      if (!atividade) {
        throw new BadRequestException(
          this.appI18n.t('mobile.DUVIDA.ATIVIDADE_NAO_ENCONTRADA')
        );
      }
    }

    const query = this.duvidaRepository
      .createQueryBuilder('duvida')
      .where('duvida.participanteId = :participanteId', { participanteId })
      .andWhere('duvida.atividadeId = :atividadeId', { atividadeId })
      .orderBy('duvida.createdAt', order)
      .skip(skip)
      .take(limit);

    const [duvidasPaginadas, total] = await query.getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    const paginacao: IPaginatedResult<Duvida> = {
      data: plainToInstance(Duvida, duvidasPaginadas),
      totalItems: total,
      totalPages: totalPages,
      currentPage: page,
      itemsPerPage: limit,
    };

    return paginacao;
  }

  async removeDuvidaParticipante(
    idDuvida: string,
    idParticipante: string
  ): Promise<string> {
    const duvida = await this.duvidaRepository.findOne({
      where: { id: idDuvida, participanteId: idParticipante },
    });

    if (!duvida) {
      throw new BadRequestException(
        this.appI18n.t('mobile.DUVIDA.NAO_EXISTE_OU_PERTENCE')
      );
    }

    await this.duvidaRepository.delete(idDuvida);

    this.eventEmitter.emit('acao.participante', {
      participanteId: idParticipante,
      acaoCategoria: ParticipanteAcaoCategoriaEnum.RemoverPerguntaAtividade,
      entidadeId: duvida.atividadeId,
      eventoId: duvida.eventoId,
    });

    return this.appI18n.t('mobile.DUVIDA.REMOVIDA_SUCESSO');
  }
}
