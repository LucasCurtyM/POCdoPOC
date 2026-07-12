import {
  OnQueueActive,
  OnQueueError,
  OnQueueFailed,
  OnQueueStalled,
  OnQueueWaiting,
  Process,
  Processor,
} from '@nestjs/bull';
import { Job } from 'bull';
import { GamificacaoService } from './gamificacao.service';
import { Logger, OnModuleInit } from '@nestjs/common';
import { ParticipanteAcaoCategoriaEnum } from '../../enum/participante-acao-categoria.enum';
import { Participante } from '../../../core/entities/participante/participante.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Processor('gamificacao')
export class GamificacaoProcessor implements OnModuleInit {
  private readonly logger = new Logger(GamificacaoProcessor.name);

  constructor(
    private readonly gamificacaoService: GamificacaoService,
    @InjectRepository(Participante)
    private readonly participanteRepository: Repository<Participante>
  ) {
  }

  onModuleInit() { }

  @Process({ name: 'registrar-acao', concurrency: 5 })
  async handleRegistrarAcao(
    job: Job<{
      participanteId: string;
      acaoCategoria: ParticipanteAcaoCategoriaEnum;
      entidadeId: string;
      eventoId: string;
    }>
  ) {


    const { participanteId, acaoCategoria, entidadeId, eventoId } = job.data;
    await this.gamificacaoService.registrarAcao(
      participanteId,
      acaoCategoria,
      entidadeId,
      eventoId
    );
  }

  @Process({ name: 'atualizar-progresso', concurrency: 5 })
  async handleAtualizarProgresso(
    job: Job<{ participanteId: string; eventoId: string }>
  ) {
    const { participanteId, eventoId } = job.data;

    await this.gamificacaoService.atualizarProgressoMissao(
      participanteId,
      eventoId
    );
  }

  @Process({ name: 'gerar-missoes', concurrency: 5 })
  async handleGerarMissoes(
    job: Job<{ eventoId: string; participanteId: string }>
  ) {
    const { eventoId, participanteId } = job.data;

    const participante = await this.participanteRepository.findOneBy({
      id: participanteId,
    });
    if (participante) {
      await this.gamificacaoService.gerarMissoesParaParticipante(
        eventoId,
        participante
      );
    } else {
      this.logger.warn(
        `Participante ${participanteId} não encontrado para gerar missões.`
      );
    }
  }

  @Process({ name: 'verificar-perfil', concurrency: 5 })
  async handleVerificarPerfil(job: Job<{ participanteId: string }>) {
    const { participanteId } = job.data;

    const participante = await this.participanteRepository.findOneBy({
      id: participanteId,
    });
    if (participante) {
      await this.gamificacaoService.verificaPerfilPreenchido(participante);
    } else {
      this.logger.warn(
        `Participante ${participanteId} não encontrado para verificar perfil.`
      );
    }
  }

  @Process({ name: 'verificar-conclusao', concurrency: 5 })
  async handleVerificarConclusao(
    job: Job<{ participanteId: string; eventoId: string }>
  ) {
    const { participanteId, eventoId } = job.data;
    await this.gamificacaoService.verificarConclusaoMissoes(
      participanteId,
      eventoId
    );
  }

  @Process({ name: 'handle-all-missions', concurrency: 5 })
  async handleAllMissions(job: Job<{ participanteId: string }>) {
    const { participanteId } = job.data;
    await this.gamificacaoService.handleAllMissions(participanteId);
  }

  @OnQueueFailed()
  onFailed(job: Job, error: Error) {
    // Log removed
  }
}
