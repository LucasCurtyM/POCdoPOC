import { BadRequestException, Injectable } from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { EventoComentarios } from 'src/core/entities/evento/evento-comentarios.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { PaginacaoDto, OrderEnum } from 'src/core/utils/paginacao.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { Repository, DataSource } from 'typeorm';

@Injectable()
export class ComentariosService {
  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(EventoComentarios)
    private readonly eventoComentariosRepository: Repository<EventoComentarios>,
    private readonly dataSource: DataSource,
    private readonly appI18n: AppI18nService
  ) {}

  async encontrarComentariosEvento(
    eventoId: string,
    paginacaoDTO: PaginacaoDto,
    clienteId: string
  ): Promise<IPaginatedResult<EventoComentarios>> {
    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId, deletedAt: null },
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.COMENTARIOS.EVENTO_NAO_ENCONTRADO')
      );
    }

    if (clienteId != evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.COMENTARIOS.ACESSO_NEGADO_CLIENTE')
      );
    }

    const {
      page = 1,
      limit = 10,
      search,
      order = OrderEnum.DESC,
    } = paginacaoDTO;
    const skip = (page - 1) * limit;

    const [comentariosPaginados, total] = await this.eventoComentariosRepository
      .createQueryBuilder('evento_comentarios')
      .where('evento_comentarios.eventoId = :eventoId', { eventoId })
      .andWhere(
        search ? 'evento_comentarios.mensagem ILIKE :searchTerm' : '1=1',
        search ? { searchTerm: `%${search}%` } : {}
      )
      .orderBy('evento_comentarios.createdAt', order)
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    const paginacao: IPaginatedResult<EventoComentarios> = {
      data: plainToInstance(EventoComentarios, comentariosPaginados),
      totalItems: total,
      totalPages: totalPages,
      currentPage: page,
      itemsPerPage: limit,
    };

    return paginacao;
  }

   async encontrarTodosComentariosEvento(
      idEvento: string,
      clienteId: string,
      keywords?: string[],
      startDate?: Date,
      endDate?: Date
    ): Promise<EventoComentarios[]> {
      const evento = await this.dataSource.query(
        `SELECT "clienteId" FROM evento WHERE id = $1 AND "deletedAt" IS NULL`,
        [idEvento]
      );
  
      if (!evento[0]) {
        throw new BadRequestException(
        this.appI18n.t('web.COMENTARIOS.EVENTO_NAO_ENCONTRADO')
      );
      }
  
      if (evento[0].clienteId !== clienteId) {
        throw new BadRequestException(
        this.appI18n.t('web.COMENTARIOS.EVENTO_NAO_DISPONIVEL')
      );
      }
  
      const parametros: any[] = [idEvento];
      const condicoes: string[] = [`c."eventoId" = $1`];
  
      let index = parametros.length + 1;
  
      if (startDate) {
        condicoes.push(`c."createdAt" >= $${index++}`);
        parametros.push(new Date(startDate.getTime() + 3 * 60 * 60 * 1000));
      }
  
      if (endDate) {
        condicoes.push(`c."createdAt" <= $${index++}`);
        parametros.push(new Date(endDate.getTime() + 3 * 60 * 60 * 1000));
      }
  
      if (keywords?.length) {
        const keywordConds = keywords.map((_, i) => {
          const idx = index + i;
          return `LOWER(c."mensagem") LIKE $${idx}`;
        });
        condicoes.push(`(${keywordConds.join(' OR ')})`);
        parametros.push(...keywords.map((k) => `%${k.toLowerCase()}%`));
      }
  
      const comentarios = await this.dataSource.query(
        `
      SELECT 
        c.id, c.mensagem, c."createdAt", c."eventoId" 
      FROM evento_comentarios c
      WHERE ${condicoes.join(' AND ')}
      ORDER BY c."createdAt" DESC
      `,
        parametros
      );
  
      return plainToInstance<EventoComentarios, any[]>(
        EventoComentarios,
        comentarios
      );
    }

  async remover(
    id: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();
    try {
      const queryBuilder =
        this.eventoComentariosRepository.createQueryBuilder(
          'evento_comentarios'
        );

      const comentario = await queryBuilder
        .leftJoinAndSelect('evento_comentarios.evento', 'evento')
        .where('evento_comentarios.id = :id', { id: id })
        .andWhere('evento.deletedAt IS NULL')
        .andWhere('evento.clienteId = :clienteId', {
          clienteId: organizador.clienteId,
        })
        .getOne();

      if (!comentario) {
        throw new BadRequestException(
        this.appI18n.t('web.COMENTARIOS.NAO_ENCONTRADO')
      );
      }

      await queryBuilder
        .update(EventoComentarios)
        .set({ updatedBy: organizador.id })
        .where('evento_comentarios.id = :id', { id: id })
        .execute();

      await queryBuilder
        .softDelete()
        .where('evento_comentarios.id = :id', { id: id })
        .execute();

      await contextRunner.commitTransaction();

      return this.appI18n.t('web.COMENTARIOS.EXCLUIDO_SUCESSO');
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }
  }
}
