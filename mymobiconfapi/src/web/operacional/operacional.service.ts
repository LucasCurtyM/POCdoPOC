import { BadRequestException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { MissaoParticipante } from 'src/core/entities/gamificacao/missao-participante.entity';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { QrCodeConfirmacaoPresenca } from 'src/core/entities/qrcode/qrcode_confirmacao_presenca';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { Between, LessThanOrEqual, Repository } from 'typeorm';
import { CumprirMissoesParticipanteDTO } from './dto/cumprir-missoes-dia.dto';
import {
  getCurrentDayEnd,
  getCurrentDayStart,
} from 'src/core/utils/date-helper';
import { AtribuiMissoesParticipanteDTO } from './dto/atribui-missoes-participante.dto';
import { ParticipanteAcaoCategoriaEnum } from 'src/core/enum/participante-acao-categoria.enum';
import { AtividadeConfiguracoes } from 'src/core/entities/atividade/atividade-configuracoes';
import { EventoComentarios } from 'src/core/entities/evento/evento-comentarios.entity';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

@Injectable()
export class OperacionalService {
  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,

    @InjectRepository(EventoComentarios)
    private readonly eventoComentariosRepository: Repository<EventoComentarios>,

    @InjectRepository(MissaoParticipante)
    private readonly missaoParticipanteRepository: Repository<MissaoParticipante>,

    @InjectRepository(Atividade)
    private readonly atividadeRepository: Repository<Atividade>,

    @InjectRepository(QrCodeConfirmacaoPresenca)
    private readonly qrCodeConfirmacaoRepository: Repository<QrCodeConfirmacaoPresenca>,

    @InjectRepository(Participante)
    private readonly participanteRepository: Repository<Participante>,

    private readonly cryptoService: CryptoService,

    private readonly eventEmitter: EventEmitter2,

    private readonly appI18n: AppI18nService
  ) {}

  async cumprirMissoesParticipante(
    cumprirMissoesParticipante: CumprirMissoesParticipanteDTO
  ) {
    const { eventoId, email } = cumprirMissoesParticipante;

    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId, deletedAt: null },
      relations: ['gamificacoes'],
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.OPERACIONAL.EVENTO_NAO_ENCONTRADO')
      );
    }

    if (!evento.gamificacoes || evento.gamificacoes?.length == 0) {
      throw new BadRequestException(
        this.appI18n.t('web.OPERACIONAL.GAMIFICACAO_NAO_ENCONTRADA')
      );
    }

    const emailCriptografado = this.cryptoService.criptografaMaoDupla(email);

    const participante = await this.participanteRepository.findOne({
      where: {
        dados: {
          email: emailCriptografado,
        },
        deletedAt: null,
      },
      relations: ['dados'],
    });

    if (!participante) {
      throw new BadRequestException(
        this.appI18n.t('web.OPERACIONAL.PARTICIPANTE_NAO_ENCONTRADO')
      );
    }

    const dataHojeInicioUtc = getCurrentDayStart();
    const dataHojeFimUtc = getCurrentDayEnd();

    const missoesParticipante = await this.missaoParticipanteRepository.find({
      where: {
        participanteId: participante.id,
        concluida: false,
        dia: Between(
          dataHojeInicioUtc.toISOString(),
          dataHojeFimUtc.toISOString()
        ),
        missao: {
          gamificacao: { eventoId },
        },
      },
      relations: ['missao', 'missao.gamificacao'],
    });

    const missoesParticipanteConcluidas = missoesParticipante.map(
      (missaoParticipante) => {
        return {
          ...missaoParticipante,
          progresso: missaoParticipante.missao.n,
          concluida: true,
        };
      }
    );

    await this.missaoParticipanteRepository.save(missoesParticipanteConcluidas);

    this.eventEmitter.emit('participante.numero_sorteio', {
      participanteId: participante.id,
      eventoId: eventoId,
    });

    return this.appI18n.t('web.OPERACIONAL.MISSOES_CONCLUIDAS_SUCESSO');
  }

  async cumprirTodasMissoesParticipante(
    cumprirMissoesParticipante: CumprirMissoesParticipanteDTO
  ) {
    const { eventoId, email } = cumprirMissoesParticipante;

    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId, deletedAt: null },
      relations: ['gamificacoes'],
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.OPERACIONAL.EVENTO_NAO_ENCONTRADO')
      );
    }

    if (!evento.gamificacoes || evento.gamificacoes?.length == 0) {
      throw new BadRequestException(
        this.appI18n.t('web.OPERACIONAL.GAMIFICACAO_NAO_ENCONTRADA')
      );
    }

    const emailCriptografado = this.cryptoService.criptografaMaoDupla(email);

    const participante = await this.participanteRepository.findOne({
      where: {
        dados: {
          email: emailCriptografado,
        },
        deletedAt: null,
      },
      relations: ['dados'],
    });

    if (!participante) {
      throw new BadRequestException(
        this.appI18n.t('web.OPERACIONAL.PARTICIPANTE_NAO_ENCONTRADO')
      );
    }

    const dataHojeFimUtc = getCurrentDayEnd();

    const missoesParticipante = await this.missaoParticipanteRepository.find({
      where: {
        participanteId: participante.id,
        concluida: false,
        dia: LessThanOrEqual(dataHojeFimUtc.toDateString()),
        missao: {
          gamificacao: { eventoId },
        },
      },
      relations: ['missao', 'missao.gamificacao'],
    });

    const missoesParticipanteConcluidas = missoesParticipante.map(
      (missaoParticipante) => {
        return {
          ...missaoParticipante,
          progresso: missaoParticipante.missao.n,
          concluida: true,
        };
      }
    );

    await this.missaoParticipanteRepository.save(missoesParticipanteConcluidas);

    this.eventEmitter.emit('participante.numero_sorteio', {
      participanteId: participante.id,
      eventoId: eventoId,
    });

    return this.appI18n.t('web.OPERACIONAL.MISSOES_CONCLUIDAS_SUCESSO');
  }

  async atribuiMissoesParticipante(
    atribuiMissoesDTO: AtribuiMissoesParticipanteDTO
  ) {
    const { eventoId } = atribuiMissoesDTO;

    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId, deletedAt: null },
      relations: [
        'gamificacoes',
        'participantes',
        'participantes.participante',
      ],
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.OPERACIONAL.EVENTO_NAO_ENCONTRADO')
      );
    }

    if (!evento.gamificacoes || evento.gamificacoes?.length == 0) {
      throw new BadRequestException(
        this.appI18n.t('web.OPERACIONAL.GAMIFICACAO_NAO_ENCONTRADA')
      );
    }

    if (!evento.participantes || evento.participantes?.length == 0) {
      throw new BadRequestException(
        this.appI18n.t('web.OPERACIONAL.SEM_PARTICIPANTES')
      );
    }

    const participantesInscritos = evento.participantes;

    participantesInscritos.forEach((participante) =>
      this.eventEmitter.emit('participante.missoes', {
        eventoId,
        participante: participante.participante,
      })
    );

    return this.appI18n.t('web.OPERACIONAL.MISSOES_ATRIBUIDAS_SUCESSO');
  }

  async checkinManual(checkinManual: {
    atividadeId: string;
    participanteEmail: string;
    needRefreshMission: boolean;
  }) {
    const { atividadeId, participanteEmail, needRefreshMission } =
      checkinManual;

    const atividade = await this.atividadeRepository.findOne({
      where: { id: atividadeId, deletedAt: null },
      relations: ['lugar', 'lugar.qrCodeSala'],
    });

    if (!atividade) {
      throw new BadRequestException(
        this.appI18n.t('web.OPERACIONAL.ATIVIDADE_NAO_ENCONTRADA')
      );
    }

    const emailCriptografado =
      this.cryptoService.criptografaMaoDupla(participanteEmail);

    const participante = await this.participanteRepository.findOne({
      where: {
        dados: {
          email: emailCriptografado,
        },
        deletedAt: null,
      },
      relations: ['dados'],
    });

    if (!participante) {
      throw new BadRequestException(
        this.appI18n.t('web.OPERACIONAL.PARTICIPANTE_NAO_ENCONTRADO')
      );
    }

    const checkin = await this.qrCodeConfirmacaoRepository.findOne({
      where: {
        atividadeId: atividadeId,
        participanteId: participante.id,
        qrCodeId: atividade.lugar.qrCodeSala.id,
      },
    });

    if (checkin) {
      throw new BadRequestException(
        this.appI18n.t('web.OPERACIONAL.CHECKIN_JA_REALIZADO')
      );
    }

    await this.qrCodeConfirmacaoRepository.save({
      qrCodeId: atividade.lugar.qrCodeSala.id,
      participanteId: participante.id,
      atividadeId: atividade.id,
    });

    if (needRefreshMission) {
      this.eventEmitter.emit('acao.participante', {
        participanteId: participante.id,
        acaoCategoria: ParticipanteAcaoCategoriaEnum.CheckinAtividade,
        entidadeId: atividade.id,
        eventoId: atividade.eventoId,
      });
    }

    return this.appI18n.t('web.OPERACIONAL.CHECKIN_REALIZADO_SUCESSO');
  }

  async atualizaConfiguracoes(
    eventoId: string,
    atualizaConfiguracoes: { checkin: boolean; perguntar: boolean }
  ) {
    // Busca todas as atividades do evento ordenadas pela programação
    const atividades = await this.atividadeRepository.find({
      where: { eventoId, deletedAt: null },
      relations: ['configuracoes'],
      order: { dataInicio: 'ASC' },
    });

    // Atualiza as configurações de todas as atividades
    const updatePromises = atividades.map(async (atividade) => {
      if (atividade.configuracoes) {
        // Se já existe configuração, atualiza
        atividade.configuracoes.checkin = atualizaConfiguracoes.checkin;
        atividade.configuracoes.perguntar = atualizaConfiguracoes.perguntar;
        return await atividade.configuracoes.save();
      }
      // Se não existe configuração, cria uma nova
      const novaConfiguracao = new AtividadeConfiguracoes();
      novaConfiguracao.checkin = atualizaConfiguracoes.checkin;
      novaConfiguracao.perguntar = atualizaConfiguracoes.perguntar;
      novaConfiguracao.atividadeId = atividade.id;
      return await novaConfiguracao.save();
    });

    // Aguarda todas as atualizações serem concluídas
    await Promise.all(updatePromises);

    // Retorna as atividades atualizadas
    return this.appI18n.t('web.OPERACIONAL.ATIVIDADES_ATUALIZADAS_SUCESSO');
  }

  async encontrarComentarios(): Promise<EventoComentarios[]> {
    const comentarios = await this.eventoComentariosRepository.find();

    return comentarios;
  }
}
