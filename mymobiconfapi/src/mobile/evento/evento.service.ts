import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { I18nContext } from 'nestjs-i18n';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Evento } from '../../core/entities/evento/evento.entity';
import { Brackets, LessThanOrEqual, Repository } from 'typeorm';
import { EventoPatrocinadores } from '../../core/entities/evento/evento-patrocinadores.entity';
import { EventoComentarios } from '../../core/entities/evento/evento-comentarios.entity';
import { plainToInstance } from 'class-transformer';
import { EventoAvisos } from 'src/core/entities/evento/evento-avisos.entity';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { MissaoParticipante } from 'src/core/entities/gamificacao/missao-participante.entity';
import { getCurrentDayEnd } from 'src/core/utils/date-helper';
import { EventoParticipante } from 'src/core/entities/evento/evento-participante.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { PatrocinadoresService } from '../patrocinadores/patrocinadores.service';
import { SubscribeEventoDto } from './dto/entrar-evento.dto';
import { EventoCodigo } from 'src/core/entities/evento/evento-codigo.entity';
import { IEventoInfo } from './interface/evento-info';

@Injectable()
export class EventoService {
  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(EventoParticipante)
    private readonly eventoParticipanteRepository: Repository<EventoParticipante>,
    @InjectRepository(EventoComentarios)
    private readonly eventoComentariosRepository: Repository<EventoComentarios>,
    @InjectRepository(EventoAvisos)
    private readonly eventoAvisoRepository: Repository<EventoAvisos>,
    @InjectRepository(Atividade)
    private readonly atividadeRepository: Repository<Atividade>,
    @InjectRepository(Questionario)
    private readonly questionarioRepository: Repository<Questionario>,
    @InjectRepository(MissaoParticipante)
    private readonly missaoParticipanteRepository: Repository<MissaoParticipante>,
    private readonly eventEmitter: EventEmitter2,
    private readonly patrocinadoresService: PatrocinadoresService,
    private readonly appI18n: AppI18nService,
    @InjectRepository(EventoCodigo)
    private readonly eventoCodigoRepository: Repository<EventoCodigo>
  ) { }

  async encontrarEventosPublicos(nome: string): Promise<IEventoInfo[]> {
    const queryBuilder = this.eventoRepository
      .createQueryBuilder('evento')
      .where('evento.ativo = true')
      .andWhere('evento.deletedAt IS NULL')
      .leftJoinAndSelect('evento.endereco', 'endereco_evento')
      .leftJoin('evento.codigo', 'codigo_evento', 'codigo_evento.ativo = true')
      .addSelect(
        'CASE WHEN codigo_evento.id IS NOT NULL THEN true ELSE false END',
        'precisaCodigo'
      );
    nome &&
      queryBuilder
        .andWhere(
          new Brackets((qb) => {
            qb.where('LOWER(evento.nome) LIKE LOWER(:nome)', {
              nome: `%${nome}%`,
            });
          })
        )
        .orderBy('evento.createdAt', 'DESC');

    const { entities: eventos, raw } = await queryBuilder.getRawAndEntities();

    const eventosComCodigo = eventos.map((evento) => {
      const row = raw.find(r => r.evento_id === evento.id);
      return {
        ...evento,
        precisaCodigo: !!row?.precisaCodigo
      } as unknown as IEventoInfo;
    });

    return eventosComCodigo;
  }

  async encontrarEventosParticipante(
    idParticipante: string
  ): Promise<{ eventos: IEventoInfo[]; eventosInscritos: IEventoInfo[] }> {
    const inscritos = this.eventoRepository
      .createQueryBuilder('evento')
      .where('evento.ativo = true')
      .andWhere('evento.deletedAt IS NULL')
      .leftJoin('evento.participantes', 'evento_participantes')
      .leftJoinAndSelect('evento.endereco', 'endereco_evento')
      .leftJoinAndSelect('evento.imagens', 'evento_imagens')
      .leftJoinAndSelect('evento.configuracoes', 'evento_configuracoes')
      .leftJoin('evento.codigo', 'codigo_evento', 'codigo_evento.ativo = true')
      .addSelect(
        'CASE WHEN codigo_evento.id IS NOT NULL THEN true ELSE false END',
        'precisaCodigo'
      )
      .andWhere('evento_participantes.participanteId = :idParticipante', {
        idParticipante,
      });

    const dataAtual = new Date();
    dataAtual.setHours(dataAtual.getHours() - 3);

    const naoInscritos = await this.eventoRepository
      .createQueryBuilder('evento')
      .where('evento.ativo = true')
      .andWhere('evento.deletedAt IS NULL')
      // .andWhere('evento.dataInicio <= :dataAtual', { dataAtual })
      // .andWhere('evento.dataFim >= :dataAtual', { dataAtual })
      .leftJoinAndSelect('evento.endereco', 'endereco_evento')
      .leftJoinAndSelect('evento.imagens', 'evento_imagens')
      .leftJoinAndSelect('evento.configuracoes', 'evento_configuracoes')
      .leftJoin('evento.codigo', 'codigo_evento', 'codigo_evento.ativo = true')
      .addSelect(
        'CASE WHEN codigo_evento.id IS NOT NULL THEN true ELSE false END',
        'precisaCodigo'
      )
      .andWhere(
        (qb) =>
          'evento.id NOT IN ' +
          qb
            .subQuery()
            .select('evento_participantes.eventoId')
            .from('evento_participantes', 'evento_participantes')
            .where('evento_participantes.participanteId = :idParticipante', {
              idParticipante,
            })
            .getQuery()
      )
      .setParameter('dataAtual', dataAtual);

    const [eventosInscritosResult, eventoBuscaResult] = await Promise.all([
      inscritos.getRawAndEntities(),
      naoInscritos.getRawAndEntities(),
    ]);

    const mapearEventos = (result: { entities: Evento[], raw: any[] }) => {
      return result.entities.map(e => {
        const rawRow = result.raw.find((r) => r.evento_id === e.id);
        return {
          ...e,
          precisaCodigo: !!rawRow?.precisaCodigo
        } as unknown as IEventoInfo;
      });
    };

    const eventosInscritosComCodigo = mapearEventos(eventosInscritosResult);
    const eventosComCodigo = mapearEventos(eventoBuscaResult);

    return {
      eventos: eventosComCodigo,
      eventosInscritos: eventosInscritosComCodigo,
    };
  }

  async obtemDadosHome(eventoId: string, participanteId: string) {
    // 1. Primeiro busca o evento (para manter consistência nas dependências)
    const evento = await this.eventoRepository
      .createQueryBuilder('evento')
      .where('evento.id = :eventoId', { eventoId })
      .andWhere('evento.ativo = true')
      .andWhere('evento.deletedAt IS NULL')
      .innerJoinAndSelect('evento.endereco', 'endereco_evento')
      .leftJoinAndSelect('evento.gamificacoes', 'gamificacao')
      .getOne();

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('mobile.EVENTO.NAO_ENCONTRADO')
      );
    }

    // 2. Busca tudo em paralelo (exceto atividades que mantêm lógica original)
    const [
      avisos,
      comentarios,
      patrocinadores,
      questionariosFiltered,
      atividadesRaw,
      missoesData,
    ] = await Promise.all([
      // Avisos
      this.eventoAvisoRepository
        .createQueryBuilder('aviso')
        .where('aviso.eventoId = :eventoId', { eventoId })
        .andWhere('aviso.deletedAt IS NULL')
        .orderBy('aviso.createdAt', 'DESC')
        .limit(5)
        .getMany(),

      // Comentários
      this.eventoComentariosRepository
        .createQueryBuilder('comentario')
        .where('comentario.eventoId = :eventoId', { eventoId })
        .andWhere('comentario.deletedAt IS NULL')
        .orderBy('comentario.createdAt', 'DESC')
        .limit(5)
        .getMany(),

      // Patrocinadores
      this.patrocinadoresService.encontrarPatrocinadoresPorEventoMobile(eventoId),

      // Questionários otimizados
      this.getQuestionariosOtimizados(eventoId, participanteId),

      // Atividades (mantém lógica original mas executa em paralelo)
      this.getAtividadesIdenticas(eventoId, participanteId),

      // Missões (usa gamificacaoId do evento já carregado)
      evento.gamificacoes.length !== 0
        ? this.getMissoesIdenticas(participanteId, evento.gamificacoes[0].id)
        : Promise.resolve([]),
    ]);

    // Atribui os dados paralelizados ao evento
    evento.avisos = avisos;
    evento.comentarios = comentarios;
    evento.patrocinadores = patrocinadores;

    // Transformação das atividades (igual à original)
    const atividadesComTags = atividadesRaw.map((r) => {
      const parsed: any = { ...r };
      if (typeof parsed.tags === 'string') {
        try {
          parsed.tags = JSON.parse(parsed.tags);
        } catch {
          // mantém original
        }
      }
      return parsed;
    });

    // Processamento dos questionários (igual à original)
    const questionariosFinal = plainToInstance(
      Questionario,
      questionariosFiltered.map((questionario) => ({
        ...questionario,
        perguntas: undefined,
      }))
    );

    return {
      atividades: atividadesComTags,
      patrocinadores: plainToInstance(
        EventoPatrocinadores,
        evento.patrocinadores
      ),
      opinioes: plainToInstance(
        EventoComentarios,
        evento.comentarios.slice(0, 5)
      ),
      questionarios: questionariosFinal,
      missoes: plainToInstance(MissaoParticipante, missoesData),
      avisos: plainToInstance(EventoAvisos, evento.avisos.slice(0, 5)),
    };
  }

  private async getQuestionariosOtimizados(
    eventoId: string,
    participanteId: string
  ) {
    // CORREÇÃO: Usar a mesma abordagem da query original
    const questionariosFiltered = await this.questionarioRepository
      .createQueryBuilder('questionario')
      .leftJoinAndSelect('questionario.tags', 'tag')
      .leftJoin('questionario.perguntas', 'pergunta') // ✅ Corrigido: usar alias válido
      .leftJoin(
        'pergunta.respostas',
        'resposta',
        'resposta.participanteId = :participanteId',
        {
          participanteId,
        }
      )
      .where('questionario.eventoId = :eventoId', { eventoId })
      .andWhere('questionario.deletedAt IS NULL')
      .andWhere('questionario.ativo IS TRUE')
      .groupBy('questionario.id')
      .addGroupBy('tag.id')
      .having('COUNT(pergunta.id) > COUNT(resposta.id)') // ✅ Corrigido: aliases consistentes
      .orderBy('questionario.createdAt', 'ASC')
      .limit(5)
      .getMany();

    return questionariosFiltered;
  }

  private async getAtividadesIdenticas(
    eventoId: string,
    participanteId: string
  ) {
    const now = new Date();
    const dataHojeFim = getCurrentDayEnd();

    const baseSelect = [
      'atividade.id as id',
      'atividade.nome as nome',
      'atividade.descricao as descricao',
      'evento.sigla as sigla',
      'atividade.dataInicio as dataInicio',
      'atividade.dataFim as dataFim',
      'lugar.nome as nomeLugar',
      'config.checkin as checkin',
      'config.perguntar as perguntar',
      `COALESCE(
            jsonb_agg(
                DISTINCT jsonb_build_object(
                    'id', tag.id,
                    'nome', tag.nome,
                    'cor', tag.cor
                )
            ) FILTER (WHERE tag.id IS NOT NULL),
            '[]'::jsonb
        ) as "tags"`,
    ];

    // atividades em andamento (quentes) - CÓDIGO ORIGINAL
    const atividadeQuenteQuery = this.atividadeRepository
      .createQueryBuilder('atividade')
      .select(baseSelect)
      .addSelect(
        'CASE WHEN ap.id IS NOT NULL THEN TRUE ELSE FALSE END',
        'inscrito'
      )
      .addSelect(
        'CASE WHEN qrc.id IS NOT NULL THEN TRUE ELSE FALSE END',
        'presencaConfirmada'
      )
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
        'qrc.participanteId = :participanteId',
        { participanteId }
      )
      .where('atividade.eventoId = :eventoId', { eventoId })
      .andWhere('atividade.deletedAt IS NULL')
      .andWhere('atividade.dataInicio <= :now AND atividade.dataFim >= :now', {
        now,
      })
      .groupBy('atividade.id')
      .addGroupBy('evento.sigla')
      .addGroupBy('lugar.nome')
      .addGroupBy('config.checkin')
      .addGroupBy('config.perguntar')
      .addGroupBy('ap.id')
      .addGroupBy('qrc.id')
      .orderBy('atividade.dataInicio', 'ASC')
      .addOrderBy('atividade.dataFim', 'ASC')
      .addOrderBy('atividade.createdAt', 'ASC')
      .take(5);

    const atvsQuentesRaw = await atividadeQuenteQuery.getRawMany();

    // busca futuras apenas se necessário - CÓDIGO ORIGINAL
    let atividadesRaw = [...atvsQuentesRaw];
    if (atvsQuentesRaw.length < 5) {
      const retrievedIds = atvsQuentesRaw.map((r) => r.id).filter(Boolean);
      const quantidadeFaltante = 5 - atvsQuentesRaw.length;

      const atividadeFuturaQuery = this.atividadeRepository
        .createQueryBuilder('atividade')
        .select(baseSelect)
        .addSelect(
          'CASE WHEN ap.id IS NOT NULL THEN TRUE ELSE FALSE END',
          'inscrito'
        )
        .addSelect(
          'CASE WHEN qrc.id IS NOT NULL THEN TRUE ELSE FALSE END',
          'presencaConfirmada'
        )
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
          'qrc.participanteId = :participanteId',
          { participanteId }
        )
        .where('atividade.eventoId = :eventoId', { eventoId })
        .andWhere('atividade.deletedAt IS NULL')
        .andWhere('atividade.dataInicio >= :now', { now })
        .orderBy('atividade.dataInicio', 'ASC')
        .addOrderBy('atividade.dataFim', 'ASC')
        .addOrderBy('atividade.createdAt', 'ASC')
        .groupBy('atividade.id')
        .addGroupBy('evento.sigla')
        .addGroupBy('lugar.nome')
        .addGroupBy('config.checkin')
        .addGroupBy('config.perguntar')
        .addGroupBy('ap.id')
        .addGroupBy('qrc.id')
        .take(quantidadeFaltante);

      if (retrievedIds.length > 0) {
        atividadeFuturaQuery.andWhere('atividade.id NOT IN (:...ids)', {
          ids: retrievedIds,
        });
      }

      const futurasRaw = await atividadeFuturaQuery.getRawMany();
      atividadesRaw = atividadesRaw.concat(futurasRaw);
    }

    // garante máximo de 5
    return atividadesRaw.slice(0, 5);
  }

  private async getMissoesIdenticas(
    participanteId: string,
    gamificacaoId: string
  ) {
    const dataHojeFim = getCurrentDayEnd();

    return await this.missaoParticipanteRepository.find({
      where: {
        participanteId,
        concluida: false,
        dia: LessThanOrEqual(dataHojeFim.toDateString()),
        missao: { gamificacaoId },
      },
      take: 3,
      relations: ['missao', 'missao.missaoCategoria'],
      order: { progresso: 'DESC' },
    });
  }

  async subscribeEvento(
    idEvento: string,
    participante: Participante,
    subscribeEventoDto: SubscribeEventoDto
  ): Promise<string> {
    const evento = await this.eventoRepository.findOneBy({
      id: idEvento,
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('mobile.EVENTO.NAO_EXISTE')
      );
    }

    const eventoCodigo = await this.eventoCodigoRepository.findOneBy({
      eventoId: idEvento,
    });

    if (eventoCodigo?.ativo && eventoCodigo.codigo !== subscribeEventoDto.codigo) {
      throw new BadRequestException(
        this.appI18n.t('mobile.EVENTO.CODIGO_INCORRETO')
      );
    }


    const { id: idParticipante } = participante;

    const eventoParticipante = await this.eventoParticipanteRepository.findOne({
      where: { eventoId: idEvento, participanteId: idParticipante },
    });

    if (eventoParticipante) {
      throw new BadRequestException(
        this.appI18n.t('mobile.EVENTO.JA_INSCRITO')
      );
    }

    const novaInscricaoEvento = {
      eventoId: idEvento,
      participanteId: idParticipante,
      createdBy: idParticipante,
      updatedBy: idParticipante,
    };

    await this.eventoParticipanteRepository.save(novaInscricaoEvento);

    this.eventEmitter.emit('participante.missoes', {
      eventoId: idEvento,
      participante: participante,
    });

    return this.appI18n.t('mobile.EVENTO.INSCRICAO_SUCESSO');
  }

  async unsubscribeEvento(
    idEvento: string,
    idParticipante: string
  ): Promise<string> {
    const eventoParticipante = await this.eventoParticipanteRepository.findOne({
      where: { eventoId: idEvento, participanteId: idParticipante },
    });

    if (!eventoParticipante) {
      throw new BadRequestException(
        this.appI18n.t('mobile.EVENTO.INSCRICAO_NAO_ENCONTRADA')
      );
    }

    await this.eventoParticipanteRepository.delete(eventoParticipante.id);

    return this.appI18n.t('mobile.EVENTO.DESINSCRICAO_SUCESSO');
  }

  async obterCacheVersion(
    eventoId: string,
  ): Promise<number> {
    const evento = await this.eventoRepository
      .createQueryBuilder('evento')
      .leftJoinAndSelect('evento.cache', 'cache')
      .where('evento.id = :eventoId', { eventoId })
      .getOne();

    if (!evento) {
      throw new NotFoundException(
        this.appI18n.t('mobile.EVENTO.NAO_ENCONTRADO')
      );
    }

    if (!evento.cache) {
      throw new NotFoundException(
        this.appI18n.t('mobile.EVENTO.CACHE_NAO_ENCONTRADA')
      );
    }

    return evento.cache.cacheVersion;
  }
}
