import { BadRequestException, Injectable } from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { Duvida } from '../../core/entities/duvida/duvida.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { OrderEnum } from '../../core/utils/paginacao.dto';
import { IPaginatedResult } from '../../core/utils/paginacao.interfaces';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { GetDuvidasQueryParamsDTO } from './dto/duvida-query-dto';
import { CryptoService } from '../../core/modules/crypto/crypto.service';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';

@Injectable()
export class DuvidaService {
  constructor(
    @InjectRepository(Duvida)
    private readonly duvidaRepository: Repository<Duvida>,
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(Atividade)
    private readonly atividadeRepository: Repository<Atividade>,
    private cryptoService: CryptoService,
    private readonly appI18n: AppI18nService
  ) {}

  async findAllDuvidas(
    getDuvidasDTO: GetDuvidasQueryParamsDTO,
    organizador: ClienteOrganizadores
  ): Promise<IPaginatedResult<Duvida>> {
    const {
      page = 1,
      limit = 10,
      order = OrderEnum.DESC,
      search,
      atividadeId,
      eventoId,
    } = getDuvidasDTO;
    const skip = (page - 1) * limit;

    if (!atividadeId && !eventoId) {
      throw new BadRequestException(
        this.appI18n.t('web.DUVIDA.INFORME_ID')
      );
    }

    if (atividadeId) {
      const atividade = await this.atividadeRepository.findOne({
        where: { id: atividadeId, deletedAt: null },
        relations: ['evento'],
      });
      if (atividade.evento.clienteId != organizador.clienteId) {
        throw new BadRequestException(
          this.appI18n.t('web.DUVIDA.ACESSO_NEGADO_CLIENTE')
        );
      }
    } else if (eventoId) {
      const evento = await this.eventoRepository.findOne({
        where: { id: eventoId },
      });
      if (evento?.clienteId !== organizador.clienteId) {
        throw new BadRequestException(
          this.appI18n.t('web.DUVIDA.ACESSO_NEGADO_CLIENTE')
        );
      }
    }

    const query = this.duvidaRepository
      .createQueryBuilder('duvida')
      .leftJoinAndSelect('duvida.participante', 'participante')
      .leftJoinAndSelect('participante.dados', 'dados')
      .leftJoinAndSelect('duvida.atividade', 'atividade')
      .where('1=1');

    if (atividadeId) {
      query.andWhere('duvida.atividadeId = :atividadeId', { atividadeId });
    } else if (eventoId) {
      query.andWhere('atividade.eventoId = :eventoId', { eventoId });
    }

    query
      .andWhere(
        search ? 'duvida.duvida ILIKE :searchTerm' : '1=1',
        search ? { searchTerm: `%${search}%` } : {}
      )
      .orderBy('duvida.createdAt', order)
      .skip(skip)
      .take(limit);

    const [duvidasPaginadas, total] = await query.getManyAndCount();

    const duvidasComNomeTratado = duvidasPaginadas.map((duvida) => {
      let nomeDescriptografado = (duvida.participante.dados.nome =
        this.cryptoService.descriptografaMaoDupla(
          duvida.participante.dados.nome
        ));
      duvida.participante.dados = { nome: nomeDescriptografado } as any;
      return duvida;
    });

    const totalPages = Math.ceil(total / limit);

    const paginacao: IPaginatedResult<Duvida> = {
      data: plainToInstance(Duvida, duvidasComNomeTratado),
      totalItems: total,
      totalPages: totalPages,
      currentPage: page,
      itemsPerPage: limit,
    };

    return paginacao;
  }

  async findOneById(
    idDuvida: string,
    organizador: ClienteOrganizadores
  ): Promise<Duvida> {
    const duvida = await this.duvidaRepository.findOne({
      where: { id: idDuvida },
      relations: ['atividade', 'atividade.evento'],
    });

    if (!duvida) {
      throw new BadRequestException(
        this.appI18n.t('web.DUVIDA.NAO_ENCONTRADA')
      );
    }

    if (duvida.atividade.evento.clienteId != organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.DUVIDA.ACESSO_NEGADO_CLIENTE')
      );
    }

    return plainToInstance(Duvida, duvida);
  }

  async removeDuvida(
    idDuvida: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const duvida = await this.findOneById(idDuvida, organizador);

    await this.duvidaRepository.delete(duvida.id);

    return this.appI18n.t('web.DUVIDA.REMOVIDA_SUCESSO');
  }

  async alternarStatusDuvida(
    idDuvida: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const duvida = await this.findOneById(idDuvida, organizador);

    duvida.lida = !duvida.lida;

    await this.duvidaRepository.save(duvida);

    const status = duvida.lida
      ? this.appI18n.t('web.DUVIDA.LIDA')
      : this.appI18n.t('web.DUVIDA.NAO_LIDA');

    return this.appI18n.t('web.DUVIDA.STATUS_ALTERADO', {
      args: { status },
    });
  }
}
