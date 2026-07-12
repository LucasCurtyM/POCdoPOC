import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, LessThanOrEqual, QueryRunner, Repository, EntityManager } from 'typeorm';
import { Gamificacao } from '../../core/entities/gamificacao/gamificacao.entity';
import { MissaoParticipante } from '../../core/entities/gamificacao/missao-participante.entity';
import { Missao } from '../../core/entities/gamificacao/missao.entity';
import {
  ConfigurarGamificacaoDto,
  MissaoConfig,
} from './dto/configura-gamificacao.dto';
import { MissaoCategoria } from '../../core/entities/gamificacao/missao-categoria.entity';
import { Evento } from '../../core/entities/evento/evento.entity';
import { NumeroSorteio } from 'src/core/entities/gamificacao/numero-sorteio.entity';
import { NumeroSorteado } from 'src/core/entities/gamificacao/numero-sorteado.entity';
import { Tag } from 'src/core/entities/tag/tag.entity';
import { OrderEnum, PaginacaoDto } from '../../core/utils/paginacao.dto';
import { plainToInstance } from 'class-transformer';
import { IPaginatedResult } from '../../core/utils/paginacao.interfaces';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { QrCodeConfirmacaoPresenca } from 'src/core/entities/qrcode/qrcode_confirmacao_presenca';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { EventoCacheService } from '../evento/evento-cache.service';
import { EventoParticipante } from '../../core/entities/evento/evento-participante.entity';

@Injectable()
export class GamificacaoService {
  constructor(
    @InjectRepository(NumeroSorteio)
    private readonly sorteioRepository: Repository<NumeroSorteio>,

    @InjectRepository(MissaoCategoria)
    private readonly missaoCategoriaRepository: Repository<MissaoCategoria>,

    @InjectRepository(Gamificacao)
    private readonly gamificacaoRepository: Repository<Gamificacao>,

    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,

    @InjectRepository(MissaoParticipante)
    private readonly missaoParticipanteRepository: Repository<MissaoParticipante>,

    @InjectRepository(Atividade)
    private readonly atividadeRepository: Repository<Atividade>,

    @InjectRepository(QrCodeConfirmacaoPresenca)
    private readonly qrCodeConfirmacaoRepository: Repository<QrCodeConfirmacaoPresenca>,

    @InjectRepository(NumeroSorteado)
    private readonly numeroSorteadoRepository: Repository<NumeroSorteado>,

    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,

    @InjectRepository(Participante)
    private readonly participanteRepository: Repository<Participante>,

    private readonly cryptoService: CryptoService,

    private readonly dataSource: DataSource,

    private readonly eventEmitter: EventEmitter2,
    private readonly appI18n: AppI18nService,
    private readonly eventoCacheService: EventoCacheService
  ) {}

  private async configuraMissoes(
    contextRunner: QueryRunner,
    gamificacao: Gamificacao,
    missaoEventoConfigDTO: MissaoConfig[],
    categorias: MissaoCategoria[],
    organizadorId: string
  ) {
    let promises = [];

    if (gamificacao.missoes) {
      const gamificacaoSendoUsada = gamificacao.missoes.some(
        (missao) =>
          missao.missoesParticipante && missao.missoesParticipante.length > 0
      );

      if (gamificacaoSendoUsada) {
        throw new BadRequestException(
          this.appI18n.t('web.GAMIFICACAO.MISSOES_EM_USO')
        );
      }

      gamificacao.missoes.forEach((missao) =>
        promises.push(contextRunner.manager.delete(Missao, { id: missao.id }))
      );
    }

    missaoEventoConfigDTO.forEach((config, indice) => {
      const categoria = categorias.find(
        (categoria) => categoria.id == config.categoriaId
      );
      if (!categoria) {
        throw new BadRequestException(
          this.appI18n.t('web.GAMIFICACAO.CATEGORIA_INVALIDA')
        );
      }

      const missao = {
        n: config.n,
        entidadeId: config.entidadeId,
        missaoCategoriaId: config.categoriaId,
        dia: config.dia,
        repetivel: true,
        reciclavel: true,
        gamificacaoId: gamificacao.id,
        createdBy: organizadorId,
        updatedBy: organizadorId,
      };

      promises.push(contextRunner.manager.save(Missao, missao));
    });

    await Promise.all(promises);
  }

  async configurarGamificacao(
    configDto: ConfigurarGamificacaoDto,
    eventoId: string,
    organizador: ClienteOrganizadores
  ) {
    const {
      ativo,
      numeroMissoes,
      premio,
      missoesEventoConfig,
      gamificationId,
    } = configDto;

    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();

    try {
      const evento = await contextRunner.manager.findOneBy(Evento, {
        id: eventoId,
      });

      if (!evento) {
        throw new BadRequestException(
          this.appI18n.t('web.GAMIFICACAO.EVENTO_NAO_EXISTE')
        );
      }

      if (evento.clienteId != organizador.clienteId) {
        throw new BadRequestException(
          this.appI18n.t('web.GAMIFICACAO.ACESSO_NEGADO_CLIENTE')
        );
      }

      let gamificacao = {} as Gamificacao;

      if (gamificationId) {
        gamificacao = await contextRunner.manager.findOne(Gamificacao, {
          where: {
            id: gamificationId,
            eventoId: eventoId,
          },
          relations: ['tags', 'missoes', 'missoes.missoesParticipante'],
        });

        if (!gamificacao) {
          throw new BadRequestException(
            this.appI18n.t('web.GAMIFICACAO.GAMIFICACAO_NAO_EXISTE_EVENTO')
          );
        }
      } else {
        const gamificacaoExistente = await contextRunner.manager.findOne(
          Gamificacao,
          {
            where: {
              eventoId: eventoId,
            },
            relations: ['tags', 'missoes', 'missoes.missoesParticipante'],
          }
        );

        if (gamificacaoExistente) {
          gamificacao = gamificacaoExistente;
        }
      }

      gamificacao.ativo = ativo;
      gamificacao.numeroMissoes = numeroMissoes;
      gamificacao.premio = premio;
      gamificacao.updatedBy = organizador.id;
      gamificacao.createdBy = organizador.id;
      gamificacao.eventoId = eventoId;

      //Define novas tags da gamificacao
      if (configDto.tagIds) {
        var tags = await Promise.all(
          configDto.tagIds.map(async (idTag) => {
            return this.tagRepository.findOne({
              where: { id: idTag, eventoId: eventoId },
            });
          })
        );
        for (const tag of tags) {
          if (!tag) {
            throw new BadRequestException(
              this.appI18n.t('web.GAMIFICACAO.TAG_NAO_ENCONTRADA')
            );
          }
        }

        gamificacao.tags = tags;
      }

      //Salva alterações
      const [savedGamificacao, missaoCategorias] = await Promise.all([
        contextRunner.manager.save(Gamificacao, gamificacao),
        contextRunner.manager.find(MissaoCategoria),
      ]);

      //Configura as missões
      await this.configuraMissoes(
        contextRunner,
        gamificacao,
        missoesEventoConfig,
        missaoCategorias,
        organizador.id
      );

      await contextRunner.commitTransaction();

      await this.eventoCacheService.invalidarCache(eventoId);

      return this.appI18n.t('web.GAMIFICACAO.CONFIGURADA_SUCESSO');
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }
  }

  async obtemCategoriasMissao() {
    return this.missaoCategoriaRepository.find();
  }

  async getGamificacoes(
    eventoId: string,
    paginacaoDTO: PaginacaoDto,
    clienteId: string
  ): Promise<IPaginatedResult<Gamificacao>> {
    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId, deletedAt: null },
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.GAMIFICACAO.EVENTO_NAO_ENCONTRADO_ID', {
          args: { id: eventoId },
        })
      );
    }

    if (evento.clienteId != clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.GAMIFICACAO.ACESSO_NEGADO_CLIENTE')
      );
    }

    const {
      page = 1,
      limit = 10,
      search,
      order = OrderEnum.DESC,
    } = paginacaoDTO;

    const skip = (page - 1) * limit;

    const [gamificacoesPaginadas, total] = await this.gamificacaoRepository
      .createQueryBuilder('gamificacao')
      .leftJoinAndSelect('gamificacao.tags', 'tags')
      .where('gamificacao.eventoId = :eventoId', { eventoId })
      .andWhere(
        search ? 'gamificacao.premio ILIKE :searchTerm' : '1=1',
        search ? { searchTerm: `%${search}%` } : {}
      )
      .orderBy('gamificacao.createdAt', order)
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    const paginacao: IPaginatedResult<Gamificacao> = {
      data: plainToInstance(Gamificacao, gamificacoesPaginadas),
      totalItems: total,
      totalPages: totalPages,
      currentPage: page,
      itemsPerPage: limit,
    };

    return paginacao;
  }

  async getGamificacao(gamificacaoId: string, clienteId: string) {
    const gamificacao = await this.gamificacaoRepository.findOne({
      where: {
        id: gamificacaoId,
      },
      relations: ['tags', 'missoes', 'missoes.missaoCategoria', 'evento'],
    });

    if (!gamificacao) {
      throw new BadRequestException(
        this.appI18n.t('web.GAMIFICACAO.NAO_ENCONTRADA')
      );
    }

    if (gamificacao.evento.clienteId != clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.GAMIFICACAO.ACESSO_NEGADO_CLIENTE')
      );
    }

    return gamificacao;
  }

  async removerGamificacao(id: string, clienteId: string) {
    const gamificacao = await this.gamificacaoRepository.findOne({
      where: { id },
      relations: ['missoes', 'missoes.missoesParticipante', 'evento'],
    });

    if (!gamificacao) {
      throw new BadRequestException(
        this.appI18n.t('web.GAMIFICACAO.NAO_EXISTE')
      );
    }

    if (gamificacao.evento.clienteId != clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.GAMIFICACAO.ACESSO_NEGADO_CLIENTE')
      );
    }

    const gamificacaoSendoUsada = gamificacao.missoes.some(
      (missao) =>
        missao.missoesParticipante && missao.missoesParticipante.length > 0
    );

    if (gamificacaoSendoUsada) {
      throw new BadRequestException(
        this.appI18n.t('web.GAMIFICACAO.GAMIFICACAO_EM_USO')
      );
    }

    await this.gamificacaoRepository.delete(gamificacao.id);

    await this.eventoCacheService.invalidarCache(gamificacao.eventoId);

    return this.appI18n.t('web.GAMIFICACAO.EXCLUIDA_SUCESSO');
  }

// ─── Método privado extraído para evitar duplicação ───────────────────────
  private async deletarDependenciasGamificacao(
    manager: EntityManager,
    gamificacaoId: string
  ): Promise<void> {
    // Busca IDs das missões da gamificação
    const missoes = await manager.findBy(Missao, { gamificacaoId });
    const missaoIds = missoes.map((m) => m.id);

    // Deleta MissaoParticipante vinculadas às missões
    if (missaoIds.length > 0) {
      await manager.delete(MissaoParticipante, { missaoId: In(missaoIds) });
    }

    // Busca IDs dos números de sorteio da gamificação
    const numerosSorteio = await manager.findBy(NumeroSorteio, { gamificacaoId });
    const numeroSorteioIds = numerosSorteio.map((ns) => ns.id);

    // Deleta NumeroSorteado vinculados aos números de sorteio
    if (numeroSorteioIds.length > 0) {
      await manager.delete(NumeroSorteado, { numeroSorteioId: In(numeroSorteioIds) });
    }

    await manager.delete(NumeroSorteio, { gamificacaoId });
    await manager.delete(Missao, { gamificacaoId });
  }

  // ──────────────────────────────────────────────────────────────────────────

  async removerGamificacaoCompleto(id: string, clienteId: string) {
    const gamificacao = await this.gamificacaoRepository.findOne({
      where: { id },
      relations: ['evento'],
    });

    if (!gamificacao) {
      throw new BadRequestException(
        this.appI18n.t('web.GAMIFICACAO.NAO_EXISTE')
      );
    }

    // !== em vez de != (igualdade estrita)
    if (gamificacao.evento.clienteId !== clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.GAMIFICACAO.ACESSO_NEGADO_CLIENTE')
      );
    }

    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();

    try {
      // Delega para o método privado reutilizável
      await this.deletarDependenciasGamificacao(
        contextRunner.manager,
        gamificacao.id
      );

      await contextRunner.manager.delete(Gamificacao, { id: gamificacao.id });
      await contextRunner.commitTransaction();
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }

    // Isolado em try/catch para não mascarar o sucesso do delete
    try {
      await this.eventoCacheService.invalidarCache(gamificacao.eventoId);
    } catch {
      // falha de cache não deve reverter uma deleção já confirmada
    }

    return this.appI18n.t('web.GAMIFICACAO.EXCLUIDA_SUCESSO');
  }

  async reconfigurarGamificacao(
    configDto: ConfigurarGamificacaoDto,
    eventoId: string,
    organizador: ClienteOrganizadores
  ) {
    const {
      ativo,
      numeroMissoes,
      premio,
      missoesEventoConfig,
      gamificationId,
    } = configDto;

    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();

    try {
      const evento = await contextRunner.manager.findOneBy(Evento, {
        id: eventoId,
      });

      if (!evento) {
        throw new BadRequestException(
          this.appI18n.t('web.GAMIFICACAO.EVENTO_NAO_EXISTE')
        );
      }

      // !== em vez de != (igualdade estrita)
      if (evento.clienteId !== organizador.clienteId) {
        throw new BadRequestException(
          this.appI18n.t('web.GAMIFICACAO.ACESSO_NEGADO_CLIENTE')
        );
      }

      let gamificacao = {} as Gamificacao;

      if (gamificationId) {
        gamificacao = await contextRunner.manager.findOne(Gamificacao, {
          where: {
            id: gamificationId,
            eventoId: eventoId,
          },
          relations: ['tags', 'missoes'],
        });

        if (!gamificacao) {
          throw new BadRequestException(
            this.appI18n.t('web.GAMIFICACAO.GAMIFICACAO_NAO_EXISTE_EVENTO')
          );
        }
      } else {
        const gamificacaoExistente = await contextRunner.manager.findOne(
          Gamificacao,
          {
            where: { eventoId },
            relations: ['tags', 'missoes'],
          }
        );

        if (gamificacaoExistente) {
          gamificacao = gamificacaoExistente;
        }
      }

      gamificacao.ativo = ativo;
      gamificacao.numeroMissoes = numeroMissoes;
      gamificacao.premio = premio;
      gamificacao.updatedBy = organizador.id;
      gamificacao.createdBy = organizador.id;
      gamificacao.eventoId = eventoId;

      // Query única para buscar todas as tags de uma vez (In)
      if (configDto.tagIds) {
        const tags = await this.tagRepository.findBy({
          id: In(configDto.tagIds),
          eventoId,
        });

        // Valida se todas as tagIds solicitadas foram encontradas
        if (tags.length !== configDto.tagIds.length) {
          throw new BadRequestException(
            this.appI18n.t('web.GAMIFICACAO.TAG_NAO_ENCONTRADA')
          );
        }

        gamificacao.tags = tags;
      }

      // Delega para o método privado reutilizável
      if (gamificacao.id) {
        await this.deletarDependenciasGamificacao(
          contextRunner.manager,
          gamificacao.id
        );

        // Remove missoes da entidade em memória para que não deem conflito depois
        gamificacao.missoes = [];
      }

      // Busca apenas as categorias usadas nas missões (In) em vez de todas
      const categoriaIdsUsadas = [
        ...new Set(missoesEventoConfig.map((c) => c.categoriaId)),
      ];
      const missaoCategorias = await contextRunner.manager.findBy(
        MissaoCategoria,
        { id: In(categoriaIdsUsadas) }
      );

      const savedGamificacao = await contextRunner.manager.save(
        Gamificacao,
        gamificacao
      );

      // Acumula as missões e valida categorias antes do insert
      const missoesParaInserir = missoesEventoConfig.map((config) => {
        const categoria = missaoCategorias.find(
          (cat) => cat.id === config.categoriaId
        );

        if (!categoria) {
          throw new BadRequestException(
            this.appI18n.t('web.GAMIFICACAO.CATEGORIA_INVALIDA')
          );
        }

        return {
          n: config.n,
          entidadeId: config.entidadeId,
          missaoCategoriaId: config.categoriaId,
          dia: config.dia,
          repetivel: true,
          reciclavel: true,
          gamificacaoId: savedGamificacao.id,
          createdBy: organizador.id,
          updatedBy: organizador.id,
        };
      });

      // Bulk insert de missões (uma query em vez de N inserts sequenciais)
      const novasMissoes = await contextRunner.manager.save(
        Missao,
        missoesParaInserir
      );

      // Reatribuir as novas missoes para todos os participantes do evento
      const eventoParticipantes = await contextRunner.manager.find(
        EventoParticipante,
        { where: { eventoId } }
      );

      const missoesParticipanteToInsert = [];
      for (const ep of eventoParticipantes) {
        for (const missao of novasMissoes) {
          missoesParticipanteToInsert.push({
            progresso: 0,
            concluida: false,
            missaoId: missao.id,
            dia: missao.dia,
            participanteId: ep.participanteId,
          });
        }
      }

      if (missoesParticipanteToInsert.length > 0) {
        const chunkSize = 1000;
        for (let i = 0; i < missoesParticipanteToInsert.length; i += chunkSize) {
          const chunk = missoesParticipanteToInsert.slice(i, i + chunkSize);
          await contextRunner.manager
            .createQueryBuilder()
            .insert()
            .into(MissaoParticipante)
            .values(chunk)
            .execute();
        }
      }

      await contextRunner.commitTransaction();
      await this.eventoCacheService.invalidarCache(eventoId);

      return this.appI18n.t('web.GAMIFICACAO.CONFIGURADA_SUCESSO');
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }
  }
}
