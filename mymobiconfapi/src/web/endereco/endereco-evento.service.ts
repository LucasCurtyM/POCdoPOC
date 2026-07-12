import { BadRequestException, Injectable } from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { CriarEnderecoEventoDto } from './dto/criar-endereco-evento.dto';
import { AtualizarEnderecoEventoDto } from './dto/atualizar-endereco-evento.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EnderecoEvento } from '../../core/entities/endereco/endereco-evento.entity';
import { DataSource } from 'typeorm';
import { EnderecoEventoLugares } from '../../core/entities/endereco/endereco-evento-lugares.entity';
import { plainToInstance } from 'class-transformer';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { QrCodeSala } from '../../core/entities/qrcode/qrcode_sala.entity';
import { GetEnderecoQueryParamsDto } from './dto/get-endereco-query-params.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { OrderEnum } from 'src/core/utils/paginacao.dto';

@Injectable()
export class EnderecoEventoService {
  constructor(
    @InjectRepository(EnderecoEvento)
    private readonly enderecoEventoRepository: Repository<EnderecoEvento>,
    @InjectRepository(EnderecoEventoLugares)
    private readonly enderecoEventoLugaresRepository: Repository<EnderecoEventoLugares>,
    private readonly dataSource: DataSource,
    @InjectRepository(QrCodeSala)
    private readonly qrCodeSalaRepository: Repository<QrCodeSala>,
    private readonly appI18n: AppI18nService
  ) {}
  async create(
    criarEnderecoEventoDto: CriarEnderecoEventoDto,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const { clienteId, id } = organizador;

    const novoEndereco = {
      ...criarEnderecoEventoDto,
      updatedBy: id,
      createdBy: id,
      clienteId: clienteId,
      enderecoCompleto: `${criarEnderecoEventoDto.logradouro}, ${criarEnderecoEventoDto.numero}, ${criarEnderecoEventoDto.bairro}, ${criarEnderecoEventoDto.cidade}, ${criarEnderecoEventoDto.cep}, ${criarEnderecoEventoDto.estado}, ${criarEnderecoEventoDto.pais}`,
    };

    await this.enderecoEventoRepository.save(novoEndereco);

    return this.appI18n.t('web.ENDERECO.CADASTRADO_SUCESSO');
  }

  async findAll(
    clienteID: string,
    query: GetEnderecoQueryParamsDto
  ): Promise<IPaginatedResult<EnderecoEvento>> {
    const { page = 1, limit = 10, order = OrderEnum.DESC, search } = query;

    const skip = (page - 1) * limit;

    const queryBuilder = this.enderecoEventoRepository
      .createQueryBuilder('endereco_evento')
      .where('endereco_evento.clienteId = :clienteID', { clienteID })
      .andWhere('endereco_evento.deletedAt IS NULL')
      .orderBy('endereco_evento.createdAt', order)
      .skip(skip)
      .take(limit);

    if (search) {
      queryBuilder.andWhere(
        '(endereco_evento.logradouro ILIKE :search OR endereco_evento.cidade ILIKE :search OR endereco_evento.estado ILIKE :search)',
        {
          search: `%${search}%`,
        }
      );
    }

    const [enderecos, total] = await queryBuilder.getManyAndCount();

    return {
      data: plainToInstance(EnderecoEvento, enderecos),
      totalItems: total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      itemsPerPage: limit,
    };
  }

  async findOneById(
    id: string,
    organizador: ClienteOrganizadores
  ): Promise<EnderecoEvento> {
    const endereco = await this.enderecoEventoRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!endereco) {
      throw new BadRequestException(
        this.appI18n.t('web.ENDERECO.NAO_ENCONTRADO')
      );
    }

    if (organizador.clienteId != endereco.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.ENDERECO.ACESSO_NEGADO_CLIENTE')
      );
    }

    return plainToInstance(EnderecoEvento, endereco);
  }

  async update(
    id: string,
    updateEnderecoEventoDto: AtualizarEnderecoEventoDto,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const endereco = await this.findOneById(id, organizador);

    const attEndereco = {
      ...endereco,
      ...updateEnderecoEventoDto,
      updatedBy: organizador.id,
      enderecoCompleto: `${updateEnderecoEventoDto.logradouro}, ${updateEnderecoEventoDto.numero}, ${updateEnderecoEventoDto.bairro}, ${updateEnderecoEventoDto.cidade}, ${updateEnderecoEventoDto.cep}, ${updateEnderecoEventoDto.estado}, ${updateEnderecoEventoDto.pais}`,
    };

    await this.enderecoEventoRepository.save(attEndereco);

    return this.appI18n.t('web.ENDERECO.ATUALIZADO_SUCESSO');
  }

  async remove(id: string, organizador: ClienteOrganizadores): Promise<string> {
    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();
    try {
      const endereco = await this.findOneById(id, organizador);

      endereco.updatedBy = organizador.id;

      await contextRunner.manager.save(EnderecoEvento, endereco);
      await contextRunner.manager.softDelete(EnderecoEvento, id);

      await contextRunner.commitTransaction();

      return this.appI18n.t('web.ENDERECO.REMOVIDO_SUCESSO');
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }
  }
}
