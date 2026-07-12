import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { ParticipanteAcaoCategoriaEnum } from '../../core/enum/participante-acao-categoria.enum';
import { Tag } from 'src/core/entities/tag/tag.entity';
import { AtividadeRawResult } from './interface/AtividadeRawResult';
import { AtividadeParticipante } from 'src/core/entities/atividade/atividade-participante.entity';

@Injectable()
export class AtividadeService {
  constructor(
    @InjectRepository(Atividade)
    private readonly atividadeRepository: Repository<Atividade>,
    @InjectRepository(AtividadeParticipante)
    private readonly atividadeParticipanteRepository: Repository<AtividadeParticipante>,
    private readonly eventEmitter: EventEmitter2,
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
    private readonly appI18n: AppI18nService
  ) { }

  async encontrarTodasPorParticipante(
    eventoId: string,
    participanteId: string
  ): Promise<{
    atividades: AtividadeRawResult[];
    tags: {
      id: string;
      nome: string;
      cor: string;
    }[];
  }> {
    // Query para buscar as tags do evento
    const tagsQuery = this.tagRepository
      .createQueryBuilder('tag')
      .select(['tag.id', 'tag.nome', 'tag.cor'])
      .where('tag.eventoId = :eventoId', { eventoId })
      .andWhere('tag.deletedAt IS NULL');

    // Query principal para atividades
    const atividadeQuery =
      this.atividadeRepository.createQueryBuilder('atividade');

    // Selecionar campos incluindo tags
    atividadeQuery.select([
      'atividade.id as id',
      'atividade.nome as nome',
      'atividade.descricao as descricao',
      'evento.sigla as sigla',
      'atividade.dataInicio as dataInicio',
      'atividade.dataFim as dataFim',
      'lugar.nome as nomeLugar',
      'config.checkin as checkin',
      'config.perguntar as perguntar',
      // Using array_agg to directly return an array of tag IDs
      'array_agg(DISTINCT CASE WHEN tag.deletedAt IS NULL THEN tag.id ELSE NULL END) FILTER (WHERE tag.id IS NOT NULL) as "tagIds"',
    ]);

    // Agregar flags para garantir uma única linha por atividade (mantendo nomes 'inscrito' e 'presencaConfirmada')
    // Postgres: BOOL_OR retorna boolean agregando múltiplas linhas
    atividadeQuery
      .addSelect('BOOL_OR(ap.id IS NOT NULL)', 'inscrito')
      .addSelect('BOOL_OR(qrc.id IS NOT NULL)', 'presencaConfirmada');

    // Junções necessárias
    atividadeQuery
      .leftJoin('atividade.lugar', 'lugar')
      .leftJoin('atividade.evento', 'evento')
      .leftJoin('atividade.configuracoes', 'config')
      .leftJoin('atividade.tags', 'tag')
      .leftJoin(
        'atividade.atividadeParticipante',
        'ap',
        'ap.participanteId = :participanteId',
        { participanteId }
      )
      .leftJoin(
        'atividade.qrCodeConfirmacoes',
        'qrc',
        'qrc.participanteId = :participanteId'
      );

    // Filtros base
    atividadeQuery
      .where('atividade.eventoId = :eventoId', { eventoId })
      .andWhere('atividade.deletedAt IS NULL')
      // agrupar por atividade.id (PK) é suficiente para permitir seleção das colunas da tabela atividade
      .groupBy('atividade.id')
      .addGroupBy('evento.sigla')
      .addGroupBy('lugar.nome')
      .addGroupBy('config.checkin')
      .addGroupBy('config.perguntar')
      // removidos ap.id e qrc.id do GROUP BY para evitar múltiplas linhas por combinações de joins
      .orderBy('atividade.dataInicio', 'ASC')
      .addOrderBy('atividade.dataFim', 'ASC')
      .addOrderBy('atividade.createdAt', 'ASC');

    // Executar as queries em paralelo
    const [atividades, tags] = await Promise.all([
      atividadeQuery.getRawMany(),
      tagsQuery.getMany(),
    ]);

    return {
      atividades,
      tags,
    };
  }


  async subscribeAtividade(
    idAtividade: string,
    idParticipante: string
  ): Promise<string> {
    const atividade = await this.atividadeRepository.findOneBy({
      id: idAtividade,
    });

    if (!atividade) {
      throw new BadRequestException(
        this.appI18n.t('mobile.ATIVIDADE.NAO_EXISTE')
      );
    }

    const atividadeParticipante =
      await this.atividadeParticipanteRepository.findOne({
        where: { atividadeId: idAtividade, participanteId: idParticipante },
        relations: ['atividade'],
      });

    if (atividadeParticipante) {
      throw new BadRequestException(
        this.appI18n.t('mobile.ATIVIDADE.JA_INSCRITO')
      );
    }

    const novaInscricaoAtividade = {
      atividadeId: idAtividade,
      participanteId: idParticipante,
      createdBy: idParticipante,
      updatedBy: idParticipante,
    };

    await this.atividadeParticipanteRepository.save(novaInscricaoAtividade);

    this.eventEmitter.emit('acao.participante', {
      participanteId: idParticipante,
      acaoCategoria: ParticipanteAcaoCategoriaEnum.AdicionarAAgenda,
      entidadeId: atividade.id,
      eventoId: atividade.eventoId,
    });

    return this.appI18n.t('mobile.ATIVIDADE.INSCRICAO_SUCESSO');
  }

  async unsubscribeAtividade(
    idAtividade: string,
    idParticipante: string
  ): Promise<string> {
    const atividadeParticipante =
      await this.atividadeParticipanteRepository.findOne({
        where: { atividadeId: idAtividade, participanteId: idParticipante },
        relations: ['atividade'],
      });

    if (!atividadeParticipante) {
      throw new BadRequestException(
        this.appI18n.t('mobile.ATIVIDADE.INSCRICAO_NAO_ENCONTRADA')
      );
    }

    await this.atividadeParticipanteRepository.delete(atividadeParticipante.id);

    this.eventEmitter.emit('acao.participante', {
      participanteId: idParticipante,
      acaoCategoria: ParticipanteAcaoCategoriaEnum.RemoverDaAgenda,
      entidadeId: idAtividade,
      eventoId: atividadeParticipante.atividade.eventoId,
    });

    return this.appI18n.t('mobile.ATIVIDADE.DESINSCRICAO_SUCESSO');
  }
}
