import { Injectable, BadRequestException } from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { EventoAvisos } from 'src/core/entities/evento/evento-avisos.entity';
import { EventoParticipante } from 'src/core/entities/evento/evento-participante.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { FirebaseService } from 'src/core/modules/notifications/firebase.service';
import { PaginacaoDto, OrderEnum } from 'src/core/utils/paginacao.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { Repository } from 'typeorm';
import { CriarAvisoDto } from './dto/criar-aviso.dto';

@Injectable()
export class AvisosService {
  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(EventoAvisos)
    private readonly eventoAvisoRepository: Repository<EventoAvisos>,
    private readonly firebaseService: FirebaseService,
    @InjectRepository(EventoParticipante)
    private readonly eventoParticipanteRepository: Repository<EventoParticipante>,
    private readonly appI18n: AppI18nService
  ) {}

  async criar(
    criarAvisoDto: CriarAvisoDto,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const evento = await this.eventoRepository.findOneBy({
      id: criarAvisoDto.eventoId,
      deletedAt: null,
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.AVISOS.EVENTO_NAO_ENCONTRADO')
      );
    }

    if (evento.clienteId != organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.AVISOS.ACESSO_NEGADO_CLIENTE')
      );
    }

    criarAvisoDto.mensagem = criarAvisoDto.mensagem.replace(
      /<script.*?>.*?<\/script>/gi,
      ''
    );

    const rawTokens = await this.eventoParticipanteRepository
      .createQueryBuilder('eventoParticipante')
      .select('fcmTokens.token', 'token')
      .innerJoin('eventoParticipante.participante', 'participante')
      .innerJoin('participante.fcmTokens', 'fcmTokens')
      .where('eventoParticipante.eventoId = :eventoId', {
        eventoId: criarAvisoDto.eventoId,
      })
      .andWhere('fcmTokens.token IS NOT NULL')
      .getRawMany();

    const fcmTokens = rawTokens.map((item) => item.token);

    if (fcmTokens && fcmTokens.length > 0) {
      this.firebaseService.enviarNotificacaoParaDispositivos(
        fcmTokens,
        'Aviso ' + evento.sigla + '!',
        criarAvisoDto.mensagem
      );
    }
    const novoAviso = {
      ...criarAvisoDto,
      createdBy: organizador.id,
      updatedBy: organizador.id,
    };

    await this.eventoAvisoRepository.save(novoAviso);

    return this.appI18n.t('web.AVISOS.CADASTRADO_SUCESSO');
  }

  async encontrarAvisosEvento(
    eventoId: string,
    paginacaoDTO: PaginacaoDto,
    clienteId: string
  ): Promise<IPaginatedResult<EventoAvisos>> {
    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId, deletedAt: null },
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.AVISOS.EVENTO_NAO_ENCONTRADO')
      );
    }

    if (clienteId != evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.AVISOS.ACESSO_NEGADO_CLIENTE')
      );
    }

    const {
      page = 1,
      limit = 10,
      search,
      order = OrderEnum.DESC,
    } = paginacaoDTO;

    const skip = (page - 1) * limit;

    const [avisosPaginados, total] = await this.eventoAvisoRepository
      .createQueryBuilder('evento_aviso')
      .where('evento_aviso.eventoId = :eventoId', { eventoId })
      .andWhere(
        search ? 'evento_aviso.mensagem ILIKE :searchTerm' : '1=1',
        search ? { searchTerm: `%${search}%` } : {}
      )
      .andWhere('evento_aviso.deletedAt IS NULL')
      .orderBy('evento_aviso.createdAt', order)
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    const paginacao: IPaginatedResult<EventoAvisos> = {
      data: plainToInstance(EventoAvisos, avisosPaginados),
      totalItems: total,
      totalPages: totalPages,
      currentPage: page,
      itemsPerPage: limit,
    };

    return paginacao;
  }

  async remover(
    id: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const aviso = await this.eventoAvisoRepository.findOne({
      where: { id },
      relations: ['evento'],
    });
    if (!aviso) {
      throw new BadRequestException(
        this.appI18n.t('web.AVISOS.NAO_ENCONTRADO')
      );
    }

    if (organizador.clienteId != aviso.evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.AVISOS.ACESSO_NEGADO_CLIENTE')
      );
    }

    aviso.updatedBy = organizador.id;

    await this.eventoAvisoRepository.save(aviso);
    //Utilizar promises nesse caso incorreu em erros
    await this.eventoAvisoRepository.softDelete(id);

    return this.appI18n.t('web.AVISOS.REMOVIDO_SUCESSO');
  }
}
