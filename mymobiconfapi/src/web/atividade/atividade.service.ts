import { BadRequestException, Injectable } from '@nestjs/common';
import { EventoCacheService } from '../evento/evento-cache.service';
import { CriarAtividadeDto } from './dto/criar-atividade.dto';
import { AtualizarAtividadeDto } from './dto/atualizar-atividade.dto';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { In, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Evento } from '../../core/entities/evento/evento.entity';
import { AtividadeCategorias } from '../../core/entities/atividade/atividade-categorias.entity';
import { plainToInstance } from 'class-transformer';
import { EnderecoEventoLugares } from '../../core/entities/endereco/endereco-evento-lugares.entity';
import { Tag } from '../../core/entities/tag/tag.entity';
import { PaginacaoDto, OrderEnum } from 'src/core/utils/paginacao.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { AtividadeConfiguracoes } from 'src/core/entities/atividade/atividade-configuracoes';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { GetAtividadeQueryParamsDTO } from './dto/atividade-query-dto';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

@Injectable()
export class AtividadeService {
  constructor(
    @InjectRepository(Atividade)
    private readonly atividadeRepository: Repository<Atividade>,
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(AtividadeCategorias)
    private readonly atividadeCategoriasRepository: Repository<AtividadeCategorias>,
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
    @InjectRepository(AtividadeConfiguracoes)
    private readonly atividadeConfiguracoesRepository: Repository<AtividadeConfiguracoes>,
    @InjectRepository(EnderecoEventoLugares)
    private readonly enderecoEventoLugaresRepository: Repository<EnderecoEventoLugares>,
    private readonly dataSource: DataSource,
    private readonly appI18n: AppI18nService,
    private readonly eventoCacheService: EventoCacheService
  ) { }

  async createAtividade(
    createAtividadeDto: CriarAtividadeDto,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();
    try {
      if (createAtividadeDto.dataFim <= createAtividadeDto.dataInicio) {
        throw new BadRequestException(
          this.appI18n.t('web.ATIVIDADE.INTERVALO_DATAS_INCORRETO')
        );
      }
      const [evento, lugar] = await Promise.all([
        this.eventoRepository.findOneBy({
          id: createAtividadeDto.eventoId,
          deletedAt: null,
        }),
        this.enderecoEventoLugaresRepository.findOneBy({
          id: createAtividadeDto.lugarId,
        }),
      ]);

      if (!evento) {
        throw new BadRequestException(
          this.appI18n.t('web.ATIVIDADE.EVENTO_NAO_ENCONTRADO')
        );
      }
      if (evento.clienteId != organizador.clienteId) {
        throw new BadRequestException(
          this.appI18n.t('web.ATIVIDADE.ACESSO_NEGADO_CLIENTE')
        );
      }
      if (!lugar) {
        throw new BadRequestException(
          this.appI18n.t('web.ATIVIDADE.LUGAR_NAO_ENCONTRADO')
        );
      }

      let tagsParaAssociar: Tag[] = [];
      if (createAtividadeDto.tagIds && createAtividadeDto.tagIds.length > 0) {
        tagsParaAssociar = await this.tagRepository.find({
          where: {
            id: In(createAtividadeDto.tagIds),
            eventoId: createAtividadeDto.eventoId,
          },
        });

        if (tagsParaAssociar.length !== createAtividadeDto.tagIds.length) {
          throw new BadRequestException(
            this.appI18n.t('web.ATIVIDADE.TAGS_INVALIDAS')
          );
        }
      }

      const atividadeParaSalvar = this.atividadeRepository.create({
        ...createAtividadeDto,
        tags: tagsParaAssociar,
        updatedBy: organizador.id,
        createdBy: organizador.id,
      });

      const atividadeSalva =
        await contextRunner.manager.save(atividadeParaSalvar);

      await contextRunner.manager.save(AtividadeConfiguracoes, {
        atividade: atividadeSalva,
        checkin: createAtividadeDto.configuracoes?.checkin ?? true,
        perguntar: createAtividadeDto.configuracoes?.perguntar ?? true,
      });

      await contextRunner.commitTransaction();

      await this.eventoCacheService.invalidarCache(createAtividadeDto.eventoId);

      return this.appI18n.t('web.ATIVIDADE.CRIADA_COM_SUCESSO');
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }
  }

  async obtemAtividadesEvento(
    eventoId: string,
    getAtividadesDTO: GetAtividadeQueryParamsDTO,
    organizador: ClienteOrganizadores
  ): Promise<IPaginatedResult<Atividade>> {
    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId, deletedAt: null },
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.ATIVIDADE.EVENTO_NAO_ENCONTRADO')
      );
    }

    if (evento.clienteId != organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.ATIVIDADE.ACESSO_NEGADO_CLIENTE')
      );
    }

    const {
      page = 1,
      limit = 10,
      search,
      tags,
      dias,
      order = OrderEnum.DESC,
    } = getAtividadesDTO;

    const skip = (page - 1) * limit;

    const queryBuilder = this.atividadeRepository
      .createQueryBuilder('atividade')
      .innerJoinAndSelect('atividade.evento', 'evento')
      .leftJoinAndSelect('atividade.lugar', 'lugar')
      .leftJoinAndSelect('atividade.tags', 'tag')
      .leftJoinAndSelect('atividade.configuracoes', 'configuracoes')
      .orderBy('atividade.dataInicio', order)
      .where('atividade.eventoId = :eventoId', { eventoId });

    if (search) {
      queryBuilder.andWhere('atividade.nome ILIKE :search', {
        search: `%${search}%`,
      });
    }

    if (tags?.length) {
      queryBuilder.andWhere('tag.id IN (:...tags)', { tags });
    }
    if (dias?.length) {
      queryBuilder.andWhere(`DATE(atividade.dataInicio) IN (:...dias)`, {
        dias,
      });
    }

    const [atividades, total] = await queryBuilder
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    const paginacao: IPaginatedResult<Atividade> = {
      data: plainToInstance(Atividade, atividades),
      totalItems: total,
      totalPages: totalPages,
      currentPage: page,
      itemsPerPage: limit,
    };

    return paginacao;
  }

  async findOneById(
    id: string,
    organizador: ClienteOrganizadores
  ): Promise<Atividade> {
    const atividade = await this.atividadeRepository
      .createQueryBuilder('atividade')
      .leftJoinAndSelect('atividade.tags', 'tag')
      .innerJoinAndSelect('atividade.evento', 'evento')
      .leftJoinAndSelect('atividade.configuracoes', 'configuracoes')
      .where('atividade.id = :id', { id })
      .getOne();

    if (!atividade) {
      throw new BadRequestException(
        this.appI18n.t('web.ATIVIDADE.NAO_ENCONTRADA')
      );
    }

    if (atividade.evento.clienteId != organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.ATIVIDADE.ACESSO_NEGADO_CLIENTE')
      );
    }

    return plainToInstance(Atividade, atividade);
  }

  async findAllCategorias(): Promise<AtividadeCategorias[]> {
    const categorias = await this.atividadeCategoriasRepository.find();
    return plainToInstance(AtividadeCategorias, categorias);
  }

  async updateAtividade(
    id: string,
    updateAtividadeDto: AtualizarAtividadeDto,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();
    try {
      if (updateAtividadeDto.dataFim <= updateAtividadeDto.dataInicio) {
        throw new BadRequestException(
          this.appI18n.t('web.ATIVIDADE.INTERVALO_DATAS_INCORRETO')
        );
      }
      const atividadeParaAtualizar = await this.findOneById(id, organizador);

      if (!atividadeParaAtualizar) {
        throw new BadRequestException(
          this.appI18n.t('web.ATIVIDADE.NAO_EXISTE_OU_SEM_PERMISSAO')
        );
      }

      if (
        updateAtividadeDto.eventoId &&
        updateAtividadeDto.eventoId !== atividadeParaAtualizar.eventoId
      ) {
        const evento = await this.eventoRepository.findOneBy({
          id: updateAtividadeDto.eventoId,
          deletedAt: null,
        });
        if (!evento)
          throw new BadRequestException(
            this.appI18n.t('web.ATIVIDADE.EVENTO_NAO_ENCONTRADO')
          );
        if (evento.clienteId !== organizador.clienteId)
          throw new BadRequestException(
            this.appI18n.t('web.ATIVIDADE.ACESSO_NEGADO_CLIENTE')
          );
      }
      if (
        updateAtividadeDto.lugarId &&
        updateAtividadeDto.lugarId !== atividadeParaAtualizar.lugarId
      ) {
        const lugar = await this.enderecoEventoLugaresRepository.findOneBy({
          id: updateAtividadeDto.lugarId,
        });
        if (!lugar)
          throw new BadRequestException(
            this.appI18n.t('web.ATIVIDADE.LUGAR_NAO_ENCONTRADO')
          );
      }

      if (updateAtividadeDto.tagIds) {
        const novasTags = await this.tagRepository.find({
          where: {
            id: In(updateAtividadeDto.tagIds),
            eventoId:
              updateAtividadeDto.eventoId || atividadeParaAtualizar.eventoId,
          },
        });
        if (novasTags.length !== updateAtividadeDto.tagIds.length) {
          throw new BadRequestException(
            this.appI18n.t('web.ATIVIDADE.TAGS_INVALIDAS')
          );
        }
        atividadeParaAtualizar.tags = novasTags;
      }

      Object.assign(atividadeParaAtualizar, updateAtividadeDto);
      atividadeParaAtualizar.updatedBy = organizador.id;

      await contextRunner.manager.save(atividadeParaAtualizar);

      if (updateAtividadeDto.configuracoes) {
        const configuracoesParaAtualizar =
          await this.atividadeConfiguracoesRepository.findOneBy({
            atividadeId: id,
          });

        if (configuracoesParaAtualizar) {
          Object.assign(
            configuracoesParaAtualizar,
            updateAtividadeDto.configuracoes
          );
          await contextRunner.manager.save(configuracoesParaAtualizar);
        } else {
          await contextRunner.manager.save(AtividadeConfiguracoes, {
            atividade: atividadeParaAtualizar,
            ...updateAtividadeDto.configuracoes,
          });
        }
      }
      await contextRunner.commitTransaction();

      await this.eventoCacheService.invalidarCache(updateAtividadeDto.eventoId || atividadeParaAtualizar.eventoId);

      return this.appI18n.t('web.ATIVIDADE.ATUALIZADA_COM_SUCESSO');
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }
  }

  async removeAtividade(
    id: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();
    try {
      const atividade = await this.findOneById(id, organizador);

      if (!atividade) {
        throw new BadRequestException(
          this.appI18n.t('web.ATIVIDADE.NAO_EXISTE')
        );
      }

      await contextRunner.manager.save(Atividade, {
        ...atividade,
        updatedBy: organizador.id,
      });

      await contextRunner.manager.softDelete(Atividade, id);

      await contextRunner.commitTransaction();

      await this.eventoCacheService.invalidarCache(atividade.eventoId);

      return this.appI18n.t('web.ATIVIDADE.REMOVIDO_SUCESSO');
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }
  }
}
