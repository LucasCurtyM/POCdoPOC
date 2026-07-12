import { BadRequestException, Injectable } from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import * as path from 'path';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { EventoPatrocinadoresImagem } from 'src/core/entities/evento/evento-patrocinadores-imagem.entity';
import { EventoPatrocinadores } from 'src/core/entities/evento/evento-patrocinadores.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { S3Service } from 'src/core/modules/aws_image/aws_image.service';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { PaginacaoDto, OrderEnum } from 'src/core/utils/paginacao.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { Repository, DataSource, In } from 'typeorm';
import { UpdateEventoPatrocinadoresDto } from './dto/atualizar-evento-patrocinadores.dto';
import { CriarEventoPatrocinadoresDto } from './dto/criar-evento-patrocinadores.dto';
import { EventoCacheService } from '../evento/evento-cache.service';

@Injectable()
export class PatrocinadoresService {
  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(EventoPatrocinadores)
    private readonly eventoPatrocinadoresRepository: Repository<EventoPatrocinadores>,
    @InjectRepository(EventoPatrocinadoresImagem)
    private readonly eventoPatrocinadoresImagem: Repository<EventoPatrocinadoresImagem>,
    private readonly dataSource: DataSource,
    private readonly s3Service: S3Service,
    private readonly cryptoService: CryptoService,
    private readonly appI18n: AppI18nService,
    private readonly eventoCacheService: EventoCacheService
  ) { }

  async criar(
    criarEventoPatrocinadorDto: CriarEventoPatrocinadoresDto,
    organizador: ClienteOrganizadores
  ): Promise<EventoPatrocinadores> {
    const evento = await this.eventoRepository.findOne({
      where: { id: criarEventoPatrocinadorDto.eventoId },
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.EVENTO_NAO_ENCONTRADO')
      );
    }

    if (evento.clienteId != organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.ACESSO_NEGADO_CLIENTE')
      );
    }

    const novoPatrocinador = {
      ...criarEventoPatrocinadorDto,
      createdBy: organizador.id,
      updatedBy: organizador.id,
    };

    const response =
      await this.eventoPatrocinadoresRepository.save(novoPatrocinador);

    await this.eventoCacheService.invalidarCache(evento.id);

    return plainToInstance(EventoPatrocinadores, response);
  }

  async encontrarPatrocinadoresEvento(
    idEvento: string,
    clienteId: string
  ): Promise<EventoPatrocinadores[]> {
    const evento = await this.eventoRepository.findOne({
      where: { id: idEvento, deletedAt: null },
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.EVENTO_NAO_ENCONTRADO')
      );
    }

    if (clienteId != evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.ACESSO_NEGADO_CLIENTE')
      );
    }

    const patrocinadores = await this.eventoPatrocinadoresRepository.find({
      where: { eventoId: idEvento },
      relations: ['imagem'],
    });

    // Supondo que cada patrocinador tem uma ou mais imagens associadas
    for (const patrocinador of patrocinadores) {
      patrocinador['patrocinadorImagemId'] = patrocinador.imagem?.id || null;
    }

    return plainToInstance(EventoPatrocinadores, patrocinadores);
  }

  async encontrarPatrocinadoresCliente(
    idCliente: string,
    paginacaoDTO: PaginacaoDto
  ): Promise<IPaginatedResult<EventoPatrocinadores>> {
    const {
      page = 1,
      limit = 10,
      search,
      order = OrderEnum.DESC,
    } = paginacaoDTO;
    const skip = (page - 1) * limit;

    const queryBuilder = this.eventoPatrocinadoresRepository.createQueryBuilder(
      'evento_patrocinadores'
    );
    queryBuilder
      .leftJoin('evento_patrocinadores.evento', 'evento')
      .leftJoin('evento_patrocinadores.imagem', 'imagem')
      .addSelect('imagem.id', 'patrocinadorImagemId')
      .andWhere('evento.clienteId = :clienteId', { clienteId: idCliente })
      .andWhere('evento.deletedAt IS NULL')
      .andWhere(
        search ? 'evento_patrocinadores.nome ILIKE :searchTerm' : '1=1',
        search ? { searchTerm: `%${search}%` } : {}
      )
      .orderBy('evento_patrocinadores.createdAt', order)
      .skip(skip)
      .take(limit);

    const total = await queryBuilder.getCount();
    const rawResults = await queryBuilder.getRawAndEntities();

    // Injeta patrocinadorImagemId manualmente
    const patrocinadores = rawResults.entities.map((patrocinador, index) => {
      const imagemId = rawResults.raw[index]['patrocinadorImagemId'];
      patrocinador['patrocinadorImagemId'] = imagemId;
      return patrocinador;
    });

    const totalPages = Math.ceil(total / limit);

    return {
      data: plainToInstance(EventoPatrocinadores, patrocinadores),
      totalItems: total,
      totalPages,
      currentPage: page,
      itemsPerPage: limit,
    };
  }

  async atualizar(
    id: string,
    updateEventoPatrocinadorDto: UpdateEventoPatrocinadoresDto,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const evento = await this.eventoRepository.findOne({
      where: { id: updateEventoPatrocinadorDto.eventoId },
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.EVENTO_NAO_ENCONTRADO')
      );
    }

    if (organizador.clienteId != evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.ACESSO_NEGADO_CLIENTE')
      );
    }

    const patrocinador = await this.eventoPatrocinadoresRepository.findOne({
      where: { id: id },
    });

    if (!patrocinador) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.NAO_ENCONTRADO')
      );
    }

    const attPatrocinador = {
      ...patrocinador,
      ...updateEventoPatrocinadorDto,
      updatedBy: organizador.id,
    };

    await this.eventoPatrocinadoresRepository.save(attPatrocinador);

    await this.eventoCacheService.invalidarCache(evento.id);

    return this.appI18n.t('web.PATROCINADORES.EDITADO_SUCESSO');
  }

  async obtemPatrocinador(
    id: string,
    clienteId: string
  ): Promise<EventoPatrocinadores> {
    const patrocinador = await this.eventoPatrocinadoresRepository.findOne({
      where: { id: id, deletedAt: null },
      relations: ['evento', 'imagem'],
    });

    if (!patrocinador) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.NAO_ENCONTRADO_DOT')
      );
    }

    if (clienteId != patrocinador.evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.ACESSO_NEGADO_CLIENTE')
      );
    }

    return plainToInstance(EventoPatrocinadores, patrocinador);
  }

  async remover(
    id: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const patrocinador = await this.eventoPatrocinadoresRepository.findOne({
      where: { id: id },
      relations: ['evento', 'imagem'],
    });

    if (!patrocinador) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.NAO_POSSIVEL_EXCLUIR')
      );
    }

    if (patrocinador.evento.clienteId !== organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.ACESSO_NEGADO_CLIENTE')
      );
    }

    // Se tiver imagem, deleta do S3 e do banco
    if (patrocinador.imagem) {
      if (patrocinador.imagem.s3Key) {
        // Remove imagem do patrocinador no S3 Bucket
        try {
          await this.s3Service.deleteImage(patrocinador.imagem.s3Key);
        } catch (error) {
          console.error(
            `Erro ao deletar imagem S3 para o patrocinador ${id}:`,
            error
          );
        }
      }
      // Remove o registro da imagem no banco 
      await this.eventoPatrocinadoresImagem.remove(patrocinador.imagem);
    }

    // Remove o patrocinador no banco 
    await this.eventoPatrocinadoresRepository.remove(patrocinador);

    await this.eventoCacheService.invalidarCache(patrocinador.eventoId);

    return this.appI18n.t('web.PATROCINADORES.EXCLUIDO_SUCESSO');
  }

  async adicionaImagemPatrocinador(
    id: string,
    arquivo: Express.Multer.File,
    organizador: ClienteOrganizadores
  ) {
    const patrocinador = await this.eventoPatrocinadoresRepository.findOne({
      where: { id: id, deletedAt: null },
      relations: ['evento'],
    });

    if (!patrocinador) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.NAO_ENCONTRADO_DOT')
      );
    }

    if (organizador.clienteId != patrocinador.evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.ACESSO_NEGADO_CLIENTE')
      );
    }

    // Validate file type
    const allowedMimeTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
    ];

    if (!allowedMimeTypes.includes(arquivo.mimetype)) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.ARQUIVO_INVALIDO')
      );
    }

    const fileName = `${this.cryptoService.generateRandomUUIID()}${path.extname(arquivo.originalname).toLowerCase()}`;
    const key = `${process.env.AWS_IMAGE_FOLDER_PREFIX}/patrocinadores/${patrocinador.evento.id}/${patrocinador.id}/${fileName}`;

    await this.removeImagemPatrocinador(id, organizador.clienteId);

    let imagem = await this.eventoPatrocinadoresImagem.findOne({
      where: { patrocinadorId: id },
    });

    const s3Key = await this.s3Service.uploadImage(arquivo, key);

    const publicUrl = this.s3Service.getPublicUrl(s3Key);

    if (imagem) {
      imagem.url = publicUrl;
      imagem.s3Key = s3Key;
      imagem.content = null;
      imagem.fileName = fileName;
      imagem.fileSize = arquivo.size;
      imagem.mimeType = arquivo.mimetype;
      imagem.updatedBy = organizador.id;
      imagem.updatedAt = new Date();

      await this.eventoPatrocinadoresImagem.save(imagem);
    } else {
      imagem = await this.eventoPatrocinadoresImagem.save({
        url: publicUrl,
        s3Key: s3Key,
        content: null,
        fileName,
        fileSize: arquivo.size,
        mimeType: arquivo.mimetype,
        createdBy: organizador.id,
        updatedBy: organizador.id,
        patrocinadorId: patrocinador.id,
      });
    }

    await this.eventoCacheService.invalidarCache(patrocinador.eventoId);

    return this.appI18n.t('web.PATROCINADORES.IMAGEM_ATUALIZADA');
  }

  async removeImagemPatrocinador(id: string, clienteId: string) {
    const patrocinador = await this.eventoPatrocinadoresRepository.findOne({
      where: { id: id, deletedAt: null },
      relations: ['evento'],
    });

    if (!patrocinador) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.NAO_ENCONTRADO_DOT')
      );
    }

    if (clienteId != patrocinador.evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.PATROCINADORES.ACESSO_NEGADO_CLIENTE')
      );
    }

    const imagem = await this.eventoPatrocinadoresImagem.findOne({
      where: { patrocinadorId: patrocinador.id },
    });

    if (!imagem) {
      return this.appI18n.t('web.PATROCINADORES.SEM_IMAGEM');
    }

    if (imagem.s3Key) {
      await this.s3Service.deleteImage(imagem.s3Key);
    }

    await this.eventoPatrocinadoresImagem.remove(imagem);

    await this.eventoCacheService.invalidarCache(patrocinador.eventoId);

    return this.appI18n.t('web.PATROCINADORES.IMAGEM_REMOVIDA');
  }
}
