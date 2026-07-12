import { BadRequestException } from '@nestjs/common';
import { EventoCacheService } from '../evento/evento-cache.service';
import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Injectable } from '@nestjs/common';
import { AtualizarQuestionarioDto } from './dto/atualizar-questionario.dto';
import { plainToInstance } from 'class-transformer';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { QuestionarioPerguntaOpcoes } from 'src/core/entities/questionario/questionario-pergunta-opcoes.entity';
import { QuestionarioPerguntas } from 'src/core/entities/questionario/questionario-perguntas.entity';
import { PreencherQuestionarioDto } from './dto/preencher-questionario.dto';
import { Tag } from 'src/core/entities/tag/tag.entity';
import { OrderEnum, PaginacaoDto } from 'src/core/utils/paginacao.dto';
import { IPaginatedResult } from '../../core/utils/paginacao.interfaces';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

@Injectable()
export class QuestionarioService {
  constructor(
    @InjectRepository(Questionario)
    private readonly questionarioRepository: Repository<Questionario>,
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(QuestionarioPerguntas)
    private readonly perguntasRepository: Repository<QuestionarioPerguntas>,
    @InjectRepository(QuestionarioPerguntaOpcoes)
    private readonly perguntaOpcoesRepository: Repository<QuestionarioPerguntaOpcoes>,
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
    private readonly appI18n: AppI18nService,
    private readonly eventoCacheService: EventoCacheService
  ) { }

  async preencherQuestionario(
    organizadorId: string,
    idQuestionario: string,
    preencherQuestionarioDto: PreencherQuestionarioDto
  ): Promise<string> {
    const questionario = await this.questionarioRepository.findOne({
      where: { id: idQuestionario, ativo: true },
      relations: ['perguntas', 'perguntas.opcoes', 'perguntas.respostas'],
    });

    if (!questionario) {
      throw new BadRequestException(
        this.appI18n.t('web.QUESTIONARIO.NAO_ENCONTRADO')
      );
    }

    const jaExistemRespostas =
      questionario.perguntas &&
      questionario.perguntas.length > 0 &&
      questionario.perguntas[0].respostas &&
      questionario.perguntas[0].respostas.length > 0;

    if (jaExistemRespostas) {
      throw new BadRequestException(
        this.appI18n.t('web.QUESTIONARIO.MODIFICACAO_IMPEDIDA')
      );
    }

    if (questionario.perguntas && questionario.perguntas.length > 0) {
      const todasOpcoes = [];
      questionario.perguntas.forEach((pergunta) => {
        if (pergunta.aberta) return;

        todasOpcoes.push(pergunta.opcoes);
      });

      //Remove todas as opções
      await Promise.all(
        todasOpcoes.map((opcao) => this.perguntaOpcoesRepository.delete(opcao))
      );
      //Remove todas as perguntas
      await Promise.all(
        questionario.perguntas.map((pergunta) =>
          this.perguntasRepository.delete({ id: pergunta.id })
        )
      );
    }

    //Preenche novas perguntas e opções
    for (const p of preencherQuestionarioDto.perguntas) {
      const perguntaSalva = await this.perguntasRepository.save({
        pergunta: p.pergunta,
        aberta: p.aberta,
        tipoPerguntaId: p.tipoPerguntaId,
        questionarioId: idQuestionario,
        createdBy: organizadorId,
        updatedBy: organizadorId,
      });

      //Preenche opções da pergunta
      if (!p.aberta && p.opcoes) {
        for (const opcao of p.opcoes) {
          await this.perguntaOpcoesRepository.save({
            perguntaId: perguntaSalva.id,
            opcao: opcao.texto,
            createdBy: organizadorId,
            updatedBy: organizadorId,
          });
        }
      }
    }

    return this.appI18n.t('web.QUESTIONARIO.PREENCHIDO_SUCESSO');
  }

  async preencherTagsQuestionario(
    questionario: Questionario,
    tagIds?: string[]
  ): Promise<string> {
    if (tagIds) {
      var tags = await Promise.all(
        tagIds.map(async (idTag) => {
          return this.tagRepository.findOne({
            where: { id: idTag, eventoId: questionario.eventoId },
          });
        })
      );
      for (const tag of tags) {
        if (!tag) {
          throw new BadRequestException(
            this.appI18n.t('web.QUESTIONARIO.TAG_NAO_ENCONTRADA')
          );
        }
      }
      await this.questionarioRepository.save({
        ...questionario,
        tags: tags,
      });
    }

    return this.appI18n.t('web.QUESTIONARIO.TAGS_ATUALIZADAS');
  }

  async encontrarQuestionariosEvento(
    eventoId: string,
    paginacaoDTO: PaginacaoDto,
    clienteId: string
  ): Promise<IPaginatedResult<Questionario>> {
    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId, deletedAt: null },
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.QUESTIONARIO.EVENTO_NAO_ENCONTRADO', {
          args: { id: eventoId },
        })
      );
    }

    if (clienteId != evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.QUESTIONARIO.ACESSO_NEGADO_CLIENTE')
      );
    }

    const {
      page = 1,
      limit = 10,
      search,
      order = OrderEnum.DESC,
    } = paginacaoDTO;

    const skip = (page - 1) * limit;

    const [questionariosPaginados, total] = await this.questionarioRepository
      .createQueryBuilder('questionario')
      .leftJoinAndSelect('questionario.tags', 'tag')
      .where('questionario.eventoId = :eventoId', { eventoId })
      .andWhere(
        search ? 'questionario.nome ILIKE :searchTerm' : '1=1',
        search ? { searchTerm: `%${search}%` } : {}
      )
      .andWhere('questionario.deletedAt IS NULL')
      .orderBy('questionario.createdAt', order)
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    const paginacao: IPaginatedResult<Questionario> = {
      data: plainToInstance(Questionario, questionariosPaginados),
      totalItems: total,
      totalPages: totalPages,
      currentPage: page,
      itemsPerPage: limit,
    };

    return paginacao;
  }

  async encontrarQuestionarioPorId(
    id: string,
    clienteId: string
  ): Promise<Questionario> {
    const queryBuilder = this.questionarioRepository
      .createQueryBuilder('questionario')
      .leftJoinAndSelect('questionario.evento', 'evento')
      .leftJoinAndSelect('questionario.perguntas', 'perguntas')
      .leftJoinAndSelect('questionario.tags', 'tag')
      .leftJoinAndSelect('perguntas.opcoes', 'opcoes')
      .where('questionario.id = :id', { id })
      .andWhere('questionario.deletedAt IS NULL')
      .addOrderBy('questionario.createdAt', 'ASC')
      .addOrderBy('perguntas.createdAt', 'ASC')
      .addOrderBy('opcoes.createdAt', 'ASC');

    const questionario = await queryBuilder.getOne();

    if (!questionario) {
      throw new BadRequestException(
        this.appI18n.t('web.QUESTIONARIO.NAO_ENCONTRADO')
      );
    }

    if (clienteId != questionario.evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.QUESTIONARIO.ACESSO_NEGADO_CLIENTE')
      );
    }

    return plainToInstance(Questionario, questionario);
  }

  async atualizarQuestionario(
    organizador: ClienteOrganizadores,
    atualizarQuestionarioDto: AtualizarQuestionarioDto
  ): Promise<string> {
    let questionario: Questionario = {} as Questionario;
    if (atualizarQuestionarioDto.id) {
      questionario = await this.questionarioRepository.findOne({
        where: {
          id: atualizarQuestionarioDto.id,
          ativo: true,
          deletedAt: null,
        },
        relations: ['tags', 'evento'],
      });

      if (!questionario) {
        throw new BadRequestException(
          this.appI18n.t('web.QUESTIONARIO.NAO_ENCONTRADO')
        );
      }

      if (organizador.clienteId != questionario.evento.clienteId) {
        throw new BadRequestException(
          this.appI18n.t('web.QUESTIONARIO.ACESSO_NEGADO_CLIENTE')
        );
      }
    }

    questionario.nome = atualizarQuestionarioDto.nome ?? questionario.nome;
    questionario.descricao =
      atualizarQuestionarioDto.descricao ?? questionario.descricao;
    questionario.createdBy = questionario.createdBy ?? organizador.id;
    questionario.updatedBy = organizador.id;
    questionario.eventoId =
      atualizarQuestionarioDto.eventoId ?? questionario.eventoId;
    questionario.atividadeId =
      atualizarQuestionarioDto.atividadeId ?? questionario.atividadeId;

    const novoQuestionario =
      await this.questionarioRepository.save(questionario);

    await Promise.all([
      await this.preencherQuestionario(
        organizador.id,
        novoQuestionario.id,
        atualizarQuestionarioDto
      ),

      await this.preencherTagsQuestionario(
        novoQuestionario,
        atualizarQuestionarioDto.tagIds
      ),
    ]);

    await this.eventoCacheService.invalidarCache(novoQuestionario.eventoId);

    return this.appI18n.t('web.QUESTIONARIO.ATUALIZADO_SUCESSO');
  }

  async atualizaStatusQuestionario(
    id: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const questionario = await this.questionarioRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['evento'],
    });

    if (!questionario) {
      throw new BadRequestException(
        this.appI18n.t('web.QUESTIONARIO.NAO_ENCONTRADO')
      );
    }

    if (organizador.clienteId != questionario.evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.QUESTIONARIO.ACESSO_NEGADO_CLIENTE')
      );
    }

    await this.questionarioRepository.save({
      ...questionario,
      ativo: !questionario.ativo,
      updatedBy: organizador.id,
    });

    await this.eventoCacheService.invalidarCache(questionario.eventoId);

    return this.appI18n.t('web.QUESTIONARIO.STATUS_ATUALIZADO');
  }

  async removerQuestionario(
    id: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const questionario = await this.questionarioRepository.findOne({
      where: { id },
      relations: ['evento'],
    });

    if (!questionario) {
      throw new BadRequestException(
        this.appI18n.t('web.QUESTIONARIO.NAO_ENCONTRADO')
      );
    }

    if (organizador.clienteId != questionario.evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.QUESTIONARIO.ACESSO_NEGADO_CLIENTE')
      );
    }

    questionario.ativo = false;
    questionario.updatedBy = organizador.id;

    await this.questionarioRepository.save(questionario);
    await this.questionarioRepository.softDelete(id);

    await this.eventoCacheService.invalidarCache(questionario.eventoId);

    return this.appI18n.t('web.QUESTIONARIO.REMOVIDO_SUCESSO');
  }
}
