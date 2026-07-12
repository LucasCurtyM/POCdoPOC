import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ParticipanteAcaoCategoriaEnum } from '../../enum/participante-acao-categoria.enum';
import { Participante } from '../../../core/entities/participante/participante.entity';

import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';

@Injectable()
export class GamificacaoListener implements OnModuleInit {
  private readonly logger = new Logger(GamificacaoListener.name);

  constructor(
    @InjectQueue('gamificacao') private readonly gamificacaoQueue: Queue
  ) {}

  onModuleInit() {}



  @OnEvent('acao.registrada')
  async handleAcaoRegistradaEvent(payload: {
    participanteId: string;
    eventoId: string;
    traceId?: string;
  }) {
    const { participanteId, eventoId } = payload;
    await this.gamificacaoQueue.add(
      'atualizar-progresso',
      {
        participanteId,
        eventoId,
      },
      {
        attempts: 3,
        backoff: 5000,
        removeOnComplete: true,
        removeOnFail: true,
      }
    );
  }

  //@SafeEvent('Processando evento acao.participante')
  @OnEvent('acao.participante')
  async handleAcaoParticipanteEvent(payload: {
    participanteId: string;
    acaoCategoria: ParticipanteAcaoCategoriaEnum;
    entidadeId: string;
    eventoId: string;
    traceId?: string;
  }) {
    const { participanteId, acaoCategoria, entidadeId, eventoId } = payload;
    await this.gamificacaoQueue.add(
      'registrar-acao',
      {
        participanteId,
        acaoCategoria,
        entidadeId,
        eventoId,
      },
      {
        attempts: 3,
        backoff: 5000,
        removeOnComplete: true,
        removeOnFail: true,
      }
    );

  }

  @OnEvent('acao.participante-perfil')
  async handlePreenchimentoPerfil(payload: {
    participante: Participante;
    traceId?: string;
  }) {
    // Payload by Reference: Extract ID
    const participanteId = payload.participante.id;
    await this.gamificacaoQueue.add(
      'verificar-perfil',
      {
        participanteId,
      },
      {
        attempts: 3,
        backoff: 5000,
        removeOnComplete: true,
        removeOnFail: true,
      }
    );
  }

  @OnEvent('participante.missoes')
  async handleParticipanteInscrito(event: {
    eventoId: string;
    participante: Participante;
    traceId?: string;
  }) {
    const { eventoId, participante } = event;
    const participanteId = participante.id;

    await this.gamificacaoQueue.add(
      'gerar-missoes',
      {
        eventoId,
        participanteId,
      },
      {
        attempts: 3,
        backoff: 5000,
        removeOnComplete: true,
        removeOnFail: true,
      }
    );
  }

  @OnEvent('participante.numero_sorteio')
  async handleParticipanteSorteio(event: {
    eventoId: string;
    participanteId: string;
    traceId?: string;
  }) {
    const { eventoId, participanteId } = event;

    await this.gamificacaoQueue.add(
      'verificar-conclusao',
      {
        participanteId,
        eventoId,
      },
      {
        attempts: 3,
        backoff: 5000,
        removeOnComplete: true,
        removeOnFail: true,
      }
    );
  }

  @OnEvent('participante.verifica_todas_missoes')
  async handleAllMissions(event: { participanteId: string; traceId?: string }) {
    const { participanteId } = event;

    await this.gamificacaoQueue.add(
      'handle-all-missions',
      {
        participanteId,
      },
      {
        attempts: 3,
        backoff: 5000,
        removeOnComplete: true,
        removeOnFail: true,
      }
    );
  }
}
