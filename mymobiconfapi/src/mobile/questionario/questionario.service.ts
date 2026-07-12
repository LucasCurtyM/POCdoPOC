import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Injectable } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { QuestionarioPerguntas } from 'src/core/entities/questionario/questionario-perguntas.entity';
import { QuestionarioRespostaParticipante } from 'src/core/entities/questionario/questionario-resposta-participante.entity';
import { EnviarRespostaDto } from './dto/enviar-resposta-questionario.dto';

import { In } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { ParticipanteAcaoCategoriaEnum } from 'src/core/enum/participante-acao-categoria.enum';
@Injectable()
export class QuestionarioService {
  constructor(
    @InjectRepository(Questionario)
    private readonly questionarioRepository: Repository<Questionario>,
    @InjectRepository(QuestionarioPerguntas)
    private readonly perguntasRepository: Repository<QuestionarioPerguntas>,
    private readonly eventEmitter: EventEmitter2,
    private readonly appI18n: AppI18nService
  ) { }

  async enviarResposta(
    participanteId: string,
    questionarioId: string,
    respostas: EnviarRespostaDto[]
  ): Promise<string> {
    const perguntaIds = respostas.map((resposta) => resposta.perguntaId);

    // evita duplicatas no payload
    const uniquePerguntaIds = Array.from(new Set(perguntaIds));
    if (uniquePerguntaIds.length !== perguntaIds.length) {
      throw new BadRequestException(
        this.appI18n.t('mobile.QUESTIONARIO.PERGUNTAS_DUPLICADAS')
      );
    }

    // transaction para evitar race conditions (checar e inserir atomicamente)
    const result = await this.questionarioRepository.manager.transaction(
      async (manager) => {
        // busca somente os campos necessários
        const questionario = await manager.getRepository(Questionario).findOne({
          where: { id: questionarioId, ativo: true },
          select: ['id', 'eventoId'],
        });

        if (!questionario) {
          throw new BadRequestException(
            this.appI18n.t('mobile.QUESTIONARIO.NAO_ENCONTRADO')
          );
        }

        // verifica se todas as perguntas existem e pertencem ao questionário
        const perguntasCount = await manager
          .getRepository(QuestionarioPerguntas)
          .count({
            where: { id: In(uniquePerguntaIds), questionarioId },
          });

        if (perguntasCount !== uniquePerguntaIds.length) {
          throw new BadRequestException(
            this.appI18n.t('mobile.QUESTIONARIO.PERGUNTAS_NAO_ENCONTRADAS')
          );
        }

        // verifica se já existem respostas do participante para essas perguntas
        const respostasExistentesCount = await manager
          .getRepository(QuestionarioRespostaParticipante)
          .count({
            where: { participanteId, perguntaId: In(uniquePerguntaIds) },
          });

        if (respostasExistentesCount > 0) {
          throw new BadRequestException(
            this.appI18n.t('mobile.QUESTIONARIO.JA_RESPONDIDO')
          );
        }

        // prepara valores para insert em massa
        const insertValues = respostas.map((r) => ({
          perguntaId: r.perguntaId,
          resposta: r.resposta ?? null,
          opcaoEscolhidaId: r.opcaoEscolhidaId ?? null,
          participanteId,
          createdBy: participanteId,
          updatedBy: participanteId,
        }));

        // insert em massa
        await manager
          .createQueryBuilder()
          .insert()
          .into(QuestionarioRespostaParticipante)
          .values(insertValues)
          .execute();

        return questionario; // para emitir evento após commit
      }
    );

    // emitir evento após commit
    this.eventEmitter.emit('acao.participante', {
      participanteId,
      acaoCategoria: ParticipanteAcaoCategoriaEnum.ResponderQuestionario,
      entidadeId: result.id,
      eventoId: result.eventoId,
    });

    return this.appI18n.t('mobile.QUESTIONARIO.RESPOSTAS_ENVIADAS');
  }

  async encontrarQuestionariosEvento(
    eventoId: string,
    participanteId: string,
    atividadeId?: string
  ): Promise<any[]> {
    const queryBuilder = this.questionarioRepository
      .createQueryBuilder('questionario')
      .leftJoinAndSelect('questionario.tags', 'tag')
      .where('questionario.eventoId = :eventoId', { eventoId })
      .andWhere('questionario.deletedAt IS NULL')
      .andWhere('questionario.ativo IS TRUE')
      .addOrderBy('questionario.createdAt', 'ASC');

    if (atividadeId) {
      queryBuilder.andWhere('questionario.atividadeId = :atividadeId', {
        atividadeId,
      });
    }

    const existeRespostaSubQuery = this.perguntasRepository
      .createQueryBuilder('pergunta')
      .select('1')
      .innerJoin('pergunta.respostas', 'resposta')
      .where('pergunta.questionarioId = questionario.id')
      .andWhere('resposta.participanteId = :participanteId')
      .getQuery();

    queryBuilder
      .addSelect(
        `CASE WHEN EXISTS(${existeRespostaSubQuery}) THEN TRUE ELSE FALSE END`,
        'respondido'
      )
      .setParameter('participanteId', participanteId);

    const { entities, raw } = await queryBuilder.getRawAndEntities();

    const questionariosComFlag = entities.map((questionario, idx) => {
      const rawRow = raw[idx] || {};
      const respondidoRaw = rawRow.respondido;
      const respondido =
        respondidoRaw === true ||
        respondidoRaw === 'true' ||
        respondidoRaw === 't' ||
        respondidoRaw === '1';

      return {
        ...questionario,
        respondido,
        perguntas: undefined,
      };
    });

    return plainToInstance(Questionario, questionariosComFlag);
  }

  async obterDetalhesQuestionario(
    id: string,
    participanteId: string
  ): Promise<Questionario> {
    const questionario = await this.questionarioRepository
      .createQueryBuilder('questionario')
      .leftJoinAndSelect('questionario.perguntas', 'perguntas')
      .leftJoinAndSelect('perguntas.opcoes', 'opcoes')
      .leftJoinAndSelect(
        'perguntas.respostas',
        'respostas',
        'respostas.participanteId = :participanteId',
        { participanteId }
      )
      .leftJoinAndSelect('questionario.tags', 'tags')
      .where('questionario.id = :id', { id })
      .andWhere('questionario.deletedAt IS NULL')
      .orderBy('perguntas.createdAt', 'ASC')
      .addOrderBy('opcoes.createdAt', 'ASC')
      .getOne();

    if (!questionario) {
      throw new BadRequestException(
        this.appI18n.t('mobile.QUESTIONARIO.NAO_ENCONTRADO')
      );
    }

    questionario.perguntas.forEach((pergunta) => {
      pergunta.respostaParticipante = pergunta.respostas[0] || null;
      delete pergunta.respostas;
    });

    return plainToInstance(Questionario, questionario);
  }
}
