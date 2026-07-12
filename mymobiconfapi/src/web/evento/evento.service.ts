import { BadRequestException, Injectable } from '@nestjs/common';
import { I18nContext } from 'nestjs-i18n';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { CriarEventoDto } from './dto/criar-evento.dto';
import { UpdateEventoDto } from './dto/atualizar-evento.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Evento } from '../../core/entities/evento/evento.entity';
import { In, QueryRunner, Repository } from 'typeorm';
import { DataSource } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { EnderecoEvento } from '../../core/entities/endereco/endereco-evento.entity';
import { ClienteOrganizadores } from '../../core/entities/cliente/cliente-organizadores.entity';
import { EventoImagens } from 'src/core/entities/evento/evento-imagens.entity';
import * as path from 'path';
import { OrderEnum, PaginacaoDto } from '../../core/utils/paginacao.dto';
import { IPaginatedResult } from '../../core/utils/paginacao.interfaces';
import { RemoverImagensDTO } from './dto/remover-imagens.dto';
import { EventoConfiguracoes } from 'src/core/entities/evento/evento-configuracoes.entity';
import { S3Service } from 'src/core/modules/aws_image/aws_image.service';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { EventoCacheVersion } from 'src/core/entities/evento/evento-cache-version.entity';
import { EventoCacheService } from './evento-cache.service';
import { EventoCodigo } from 'src/core/entities/evento/evento-codigo.entity';
import { geraCodigo } from 'src/core/utils/gerador-codigo.util';

@Injectable()
export class EventoService {
  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(EventoConfiguracoes)
    private readonly eventoConfigsRepository: Repository<EventoConfiguracoes>,
    @InjectRepository(EnderecoEvento)
    private readonly enderecoEventoRepository: Repository<EnderecoEvento>,
    @InjectRepository(EventoImagens)
    private readonly eventoImagensRepository: Repository<EventoImagens>,
    private readonly dataSource: DataSource,
    private readonly s3Service: S3Service,
    private readonly cryptoService: CryptoService,
    private readonly appI18n: AppI18nService,
    private readonly eventoCacheService: EventoCacheService,
    @InjectRepository(EventoCodigo)
    private readonly eventocodigoRepository: Repository<EventoCodigo>
  ) { }

  async criar(
    organizador: ClienteOrganizadores,
    criarEventoDto: CriarEventoDto
  ): Promise<Evento> {
    let eventoCriado: Evento;
    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();
    try {
      if (criarEventoDto.dataFim < criarEventoDto.dataInicio) {
        throw new BadRequestException(
          this.appI18n.t('web.EVENTO.INTERVALO_DATAS_INCORRETO')
        );
      }
      const endereco = await this.enderecoEventoRepository.findOne({
        where: { id: criarEventoDto.enderecoId },
      });

      if (!endereco) {
        throw new BadRequestException(
          this.appI18n.t('web.EVENTO.ENDERECO_NAO_ENCONTRADO')
        );
      }

      const { id, clienteId } = organizador;

      const novoEvento = {
        ...criarEventoDto,
        clienteId: clienteId,
        ativo: criarEventoDto.ativo ?? false,
        precisaInscricao: criarEventoDto.precisaInscricao ?? false,
        galeriaRequerCuradoria:
          criarEventoDto.configs?.galeriaRequerCuradoria ?? false,
        nota: 0,
        createdBy: id,
        updatedBy: id,
        precisaCodigo: undefined,
      };

      eventoCriado = await contextRunner.manager.save(Evento, novoEvento);

      if (criarEventoDto.precisaCodigo) {
        const codigo: string = geraCodigo(6);
        await contextRunner.manager.save(EventoCodigo, {
          eventoId: eventoCriado.id,
          codigo,
          ativo: true,
        });
      }

      await Promise.all([
        contextRunner.manager.save(EventoConfiguracoes, {
          eventoId: eventoCriado.id,
          galeriaAtivada: criarEventoDto.configs?.galeriaAtivada ?? false,
          galeriaRequerCuradoria:
            criarEventoDto.configs?.galeriaRequerCuradoria ?? false,
          createdBy: id,
          updatedBy: id,
        }),
        this.eventoCacheService.inicializarCache(
          eventoCriado.id,
          contextRunner.manager
        ),
      ]);
      await contextRunner.commitTransaction();
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }

    return plainToInstance(Evento, eventoCriado);
  }

  async encontrarEventosCliente(
    clienteId: string,
    paginacaoDTO: PaginacaoDto
  ): Promise<IPaginatedResult<Evento>> {
    const {
      page = 1,
      limit = 10,
      order = OrderEnum.DESC,
      search,
    } = paginacaoDTO;
    const skip = (page - 1) * limit;

    const [eventos, total] = await this.eventoRepository
      .createQueryBuilder('evento')
      .orderBy('evento.createdAt', order)
      .where('evento.clienteId = :clienteId', { clienteId })
      .andWhere('evento.deletedAt IS NULL')
      .andWhere(
        search
          ? '(evento.nome ILIKE :searchTerm OR evento.sigla ILIKE :searchTerm)'
          : '1=1',
        search ? { searchTerm: `%${search}%` } : {}
      )
      .leftJoinAndSelect('evento.endereco', 'endereco_evento')
      .leftJoinAndSelect('evento.gamificacoes', 'gamificacao')
      .leftJoinAndSelect('evento.imagens', 'evento_imagens')
      .leftJoinAndSelect('evento.codigo', 'evento_codigo')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    const paginacao: IPaginatedResult<Evento> = {
      data: plainToInstance(Evento, eventos),
      totalItems: total,
      totalPages: totalPages,
      currentPage: page,
      itemsPerPage: limit,
    };
    return paginacao;
  }

  async encontrarUmPorId(id: string, clienteId: string) {
    const evento = await this.eventoRepository.findOne({
      where: { id },
      relations: ['endereco', 'gamificacoes', 'imagens', 'codigo'],
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.NAO_ENCONTRADO')
      );
    }

    if (clienteId != evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.ACESSO_NEGADO_CLIENTE')
      );
    }

    return plainToInstance(Evento, evento);
  }

  async getDatasEvento(id: string, clienteId: string): Promise<string[]> {
    const evento = await this.eventoRepository.findOne({
      where: { id },
      select: ['id', 'clienteId', 'dataInicio', 'dataFim'],
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.NAO_ENCONTRADO')
      );
    }

    if (clienteId != evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.ACESSO_NEGADO_CLIENTE')
      );
    }

    const dataInicio = new Date(`${evento.dataInicio}T12:00:00`);
    const dataFim = new Date(`${evento.dataFim}T12:00:00`);
    const datas: string[] = [];

    for (
      let dt = new Date(dataInicio);
      dt <= dataFim;
      dt.setDate(dt.getDate() + 1)
    ) {
      datas.push(dt.toISOString().split('T')[0]);
    }

    return datas;
  }

  async atualizar(
    id: string,
    updateEventoDto: UpdateEventoDto,
    organizador: ClienteOrganizadores
  ) {
    if (updateEventoDto.dataFim < updateEventoDto.dataInicio) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.INTERVALO_DATAS_INCORRETO')
      );
    }

    const endereco = await this.enderecoEventoRepository.findOne({
      where: { id: updateEventoDto.enderecoId },
    });

    if (!endereco) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.ENDERECO_NAO_ENCONTRADO')
      );
    }

    if (organizador.clienteId != endereco.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.ACESSO_NEGADO_CLIENTE')
      );
    }

    const evento = await this.eventoRepository.findOne({
      where: { id: id, deletedAt: null },
      relations: ['configuracoes', 'codigo'],
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.NAO_ENCONTRADO')
      );
    }

    if (organizador.clienteId != evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.ACESSO_NEGADO_CLIENTE')
      );
    }
    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();
    try {
      if (!evento.configuracoes) {
        const configCriada = await contextRunner.manager.save(
          EventoConfiguracoes,
          {
            eventoId: evento.id, // <-- necessário
            galeriaAtivada: updateEventoDto.configs?.galeriaAtivada ?? false,
            galeriaRequerCuradoria:
              updateEventoDto.configs?.galeriaRequerCuradoria ?? false,

            createdBy: organizador.id,
            updatedBy: organizador.id,
          }
        );

        evento.configuracoes = configCriada;
      }

      const evento_att = {
        ...evento,
        ...updateEventoDto,
        configs: undefined,
        configuracoes: {
          ...evento.configuracoes,
          galeriaAtivada:
            updateEventoDto.configs?.galeriaAtivada ??
            evento.configuracoes?.galeriaAtivada ??
            false,
          galeriaRequerCuradoria:
            updateEventoDto.configs?.galeriaRequerCuradoria ??
            evento.configuracoes?.galeriaRequerCuradoria ??
            false,
        },

        updatedBy: organizador.id,
      };

      await contextRunner.manager.save(Evento, evento_att);

      const precisaCodigo = updateEventoDto.precisaCodigo ?? false;
      if (precisaCodigo) {
        await this.criarCodigoTransacional(evento, contextRunner);
      } else {
        await this.removerCodigoTransacional(evento, contextRunner);
      }
      await contextRunner.commitTransaction();

      await this.eventoCacheService.invalidarCache(id);
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }

    await this.eventoConfigsRepository.save({
      ...evento.configuracoes,
      galeriaAtivada: true,
      galeriaRequerCuradoria: false,
      updatedBy: organizador.id,
    });

    return this.appI18n.t('web.EVENTO.ATUALIZADO_SUCESSO');
  }

  async adicionaImagensEvento(
    id: string,
    arquivos: Array<Express.Multer.File>,
    organizador: ClienteOrganizadores
  ) {
    const evento = await this.eventoRepository.findOne({
      where: { id: id, deletedAt: null },
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.NAO_ENCONTRADO')
      );
    }

    if (organizador.clienteId != evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.ACESSO_NEGADO_CLIENTE')
      );
    }

    const allowedMimeTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
    ];
    for (const arquivo of arquivos) {
      if (!allowedMimeTypes.includes(arquivo.mimetype)) {
        throw new BadRequestException(
          this.appI18n.t('web.EVENTO.TIPO_ARQUIVO_INVALIDO', {
            args: { arquivo: arquivo.originalname },
          })
        );
      }
    }

    const existingImages = await this.eventoImagensRepository.find({
      where: { eventoId: id },
    });

    await this.removeImagensEvento(
      id,
      { ids: existingImages.map((img) => img.id) },
      organizador.clienteId
    );

    await Promise.all(
      arquivos.map(async (arquivo) => {
        const fileName = `${this.cryptoService.generateRandomUUIID()}${path.extname(arquivo.originalname).toLowerCase()}`;
        const key = `${process.env.AWS_IMAGE_FOLDER_PREFIX}/eventos/${evento.id}/${fileName}`;

        const s3Key = await this.s3Service.uploadImage(arquivo, key);
        const publicUrl = this.s3Service.getPublicUrl(s3Key);

        return await this.eventoImagensRepository.save({
          url: publicUrl,
          s3Key: s3Key,
          content: null,
          eventoId: evento.id,
          createdBy: organizador.id,
          updatedBy: organizador.id,
          fileName,
          fileSize: arquivo.size,
          mimeType: arquivo.mimetype,
        });
      })
    );

    return this.appI18n.t('web.EVENTO.IMAGENS_INSERIDAS_SUCESSO');
  }

  async removeImagensEvento(
    id: string,
    removerImagensDto: RemoverImagensDTO,
    clienteId: string
  ) {
    const evento = await this.eventoRepository.findOne({
      where: { id: id, deletedAt: null },
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.NAO_ENCONTRADO')
      );
    }

    if (clienteId != evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.ACESSO_NEGADO_CLIENTE')
      );
    }

    const imagens = await this.eventoImagensRepository.find({
      where: {
        id: In(removerImagensDto.ids),
        eventoId: id,
      },
    });

    if (!imagens || imagens.length === 0) {
      return this.appI18n.t('web.EVENTO.SEM_IMAGENS');
    }

    const foundIds = imagens.map((img) => img.id);
    const notFoundIds = removerImagensDto.ids.filter(
      (id) => !foundIds.includes(id)
    );

    if (notFoundIds.length > 0) {
      console.warn(
        `Algumas imagens não foram encontradas: ${notFoundIds.join(', ')}`
      );
    }

    await Promise.all(
      imagens.map(async (imagem) => {
        try {
          if (imagem.s3Key) {
            await this.s3Service.deleteImage(imagem.s3Key);
            console.log(`Arquivo ${imagem.s3Key} removido do S3 com sucesso.`);
          } else {
            console.warn(
              `Imagem ${imagem.id} não possui s3Key, apenas removendo do banco.`
            );
          }

          await this.eventoImagensRepository.remove(imagem);
          console.log(`Registro da imagem ${imagem.id} removido do banco.`);
        } catch (error) {
          console.error(`Erro ao remover imagem ${imagem.id}:`, error);
        }
      })
    );

    return this.appI18n.t('web.EVENTO.IMAGENS_REMOVIDAS_SUCESSO');
  }

  async removerEvento(
    id: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();
    try {
      const evento = await this.eventoRepository.findOne({
        where: { id, deletedAt: null },
        relations: ['imagens'],
      });

      if (!evento) {
        throw new BadRequestException(
          this.appI18n.t('web.EVENTO.NAO_ENCONTRADO')
        );
      }

      if (organizador.clienteId != evento.clienteId) {
        throw new BadRequestException(
          this.appI18n.t('web.EVENTO.ACESSO_NEGADO_CLIENTE')
        );
      }

      evento.ativo = false;
      evento.updatedBy = organizador.id;

      await contextRunner.manager.save(Evento, evento);
      await this.removeImagensEvento(
        id,
        { ids: evento.imagens.map((img) => img.id) },
        organizador.clienteId
      );
      await contextRunner.manager.softDelete(Evento, id);

      await contextRunner.commitTransaction();

      return this.appI18n.t('web.EVENTO.REMOVIDO_SUCESSO');
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }
  }

  async inativar(
    id: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const evento = await this.eventoRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.NAO_ENCONTRADO')
      );
    }

    if (organizador.clienteId != evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.ACESSO_NEGADO_CLIENTE')
      );
    }

    evento.ativo = !evento.ativo;
    evento.updatedBy = organizador.id;

    await this.eventoRepository.save(evento);

    await this.eventoCacheService.invalidarCache(id);

    return this.appI18n.t(
      evento.ativo
        ? 'web.EVENTO.ATIVADO_SUCESSO'
        : 'web.EVENTO.INATIVADO_SUCESSO'
    );
  }

  async criarCodigoTransacional(evento: Evento, contextRunner: QueryRunner) {
    const eventoCodigoExistente = evento.codigo;

    if (eventoCodigoExistente && eventoCodigoExistente.ativo) {
      return;
    }

    if (eventoCodigoExistente && !eventoCodigoExistente.ativo) {
      eventoCodigoExistente.ativo = true;
      await contextRunner.manager.save(EventoCodigo, eventoCodigoExistente);
      return;
    }

    const codigo: string = geraCodigo(6);
    await contextRunner.manager.save(EventoCodigo, {
      eventoId: evento.id,
      codigo,
      ativo: true,
    });
  }

  async removerCodigoTransacional(evento: Evento, contextRunner: QueryRunner) {
    const eventoCodigoExistente = evento.codigo;

    if (!eventoCodigoExistente || !eventoCodigoExistente.ativo) {
      return;
    }

    eventoCodigoExistente.ativo = false;
    await contextRunner.manager.save(EventoCodigo, eventoCodigoExistente);
  }

  async atualizarCodigo(idEvento: string, organizador: ClienteOrganizadores) {
    const evento = await this.eventoRepository.findOne({
      where: { id: idEvento },
      relations: ['codigo'],
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.NAO_ENCONTRADO')
      );
    }

    if (organizador.clienteId !== evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.ACESSO_NEGADO_CLIENTE')
      );
    }

    if (!evento.codigo) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.EVENTO_SEM_CODIGO')
      );
    }

    if (!evento.codigo.ativo) {
      throw new BadRequestException(
        this.appI18n.t('web.EVENTO.CODIGO_INATIVO')
      );
    }

    const novoCodigo: string = geraCodigo(6);

    evento.codigo.codigo = novoCodigo;
    await this.eventocodigoRepository.save(evento.codigo);
    return this.appI18n.t('web.EVENTO.CODIGO_ATUALIZADO_SUCESSO');
  }
}
