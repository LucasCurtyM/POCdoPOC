import { BadRequestException, Injectable } from '@nestjs/common';
import { CriarTagDto } from './dto/criar-tag.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Tag } from '../../core/entities/tag/tag.entity';
import { AtualizarTagDto } from './dto/atualizar-tag.dto';
import { plainToInstance } from 'class-transformer';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { OrderEnum, PaginacaoDto } from '../../core/utils/paginacao.dto';
import { IPaginatedResult } from '../../core/utils/paginacao.interfaces';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

@Injectable()
export class TagService {
  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
    private readonly dataSource: DataSource,
    private readonly appI18n: AppI18nService
  ) {}
  async createTag(
    createAtividadeTag: CriarTagDto,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const evento = await this.eventoRepository.findOne({
      where: {
        id: createAtividadeTag.eventoId,
        clienteId: organizador.clienteId,
        deletedAt: null,
      },
    });

    if (!evento) {
      throw new BadRequestException(this.appI18n.t('web.TAG.EVENTO_NAO_ENCONTRADO'));
    }

    const novaTag = {
      ...createAtividadeTag,
      createdBy: organizador.id,
      updatedBy: organizador.id,
    };

    await this.tagRepository.save(novaTag);

    return this.appI18n.t('web.TAG.TAG_CRIADA_SUCESSO');
  }

  async getAllByEvento(
    idEvento: string,
    organizador: ClienteOrganizadores
  ): Promise<Tag[]> {
    const evento = await this.eventoRepository.findOne({
      where: {
        id: idEvento,
        clienteId: organizador.clienteId,
        deletedAt: null,
      },
    });

    if (!evento) {
      throw new BadRequestException(this.appI18n.t('web.TAG.EVENTO_NAO_ENCONTRADO'));
    }

    const tags = await this.tagRepository.find({
      where: { eventoId: idEvento },
    });

    return plainToInstance(Tag, tags);
  }

  async getSingleTag(id: string, clienteId: string): Promise<Tag> {
    const tag = await this.tagRepository.findOne({
      where: { id },
      relations: ['evento'],
    });

    if (!tag) {
      throw new BadRequestException(this.appI18n.t('web.TAG.TAG_NAO_ENCONTRADA'));
    }

    if (tag.evento.clienteId != clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.TAG.ACESSO_NEGADO_CLIENTE')
      );
    }

    return plainToInstance(Tag, tag);
  }

  async updateTag(
    id: string,
    updateAtividadeTag: AtualizarTagDto,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const atividadeTag = await this.tagRepository.findOne({
      where: { id: id, deletedAt: null },
      relations: ['evento'],
    });

    if (!atividadeTag) {
      throw new BadRequestException(this.appI18n.t('web.TAG.TAG_NAO_ENCONTRADA_O'));
    }

    if (atividadeTag.evento.clienteId != organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.TAG.ACESSO_NEGADO_CLIENTE')
      );
    }

    const attTag = {
      ...atividadeTag,
      ...updateAtividadeTag,
      updatedBy: organizador.id,
    };

    await this.tagRepository.save(attTag);

    return this.appI18n.t('web.TAG.TAG_EDITADA_SUCESSO');
  }

  async removeTag(
    id: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();
    try {
      const atividadeTag = await this.tagRepository.findOne({
        where: { id: id },
        relations: ['evento'],
      });

      if (!atividadeTag) {
        throw new BadRequestException(
          this.appI18n.t('web.TAG.TAG_NAO_ENCONTRADA')
        );
      }

      if (atividadeTag.evento.clienteId != organizador.clienteId) {
        throw new BadRequestException(
          this.appI18n.t('web.TAG.ACESSO_NEGADO_CLIENTE')
        );
      }

      await contextRunner.manager.save(Tag, {
        ...atividadeTag,
        updatedBy: organizador.id,
      });

      await contextRunner.manager.softDelete(Tag, id);

      await contextRunner.commitTransaction();

      return this.appI18n.t('web.TAG.REMOVIDO_SUCESSO');
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }
  }
}
