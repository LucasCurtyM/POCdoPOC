import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { ParticipanteAcaoCategoriaEnum } from '../../core/enum/participante-acao-categoria.enum';
import { addMinutes } from 'src/core/utils/date-helper';
import { ConfirmarPresencaAtividadeDto } from './dto/confirmar-presenca-atividade.dto';
import { ConfirmarPresencaEstandeDto } from './dto/confirmar-presenca-estande.dto';
import { Participante } from '../../core/entities/participante/participante.entity';
import { QrCodeConfirmacaoPresenca } from 'src/core/entities/qrcode/qrcode_confirmacao_presenca';
import { QrCodeSala } from 'src/core/entities/qrcode/qrcode_sala.entity';
import { QrCodeEstandePresenca } from 'src/core/entities/qrcode/qrcode_estande_presenca.entity';
import { EventoEstandes } from 'src/core/entities/evento/evento-estandes.entity';
import { EventoEstandesDatas } from 'src/core/entities/evento/evento-estandes-datas.entity';
import { EventoParticipante } from 'src/core/entities/evento/evento-participante.entity';
import * as moment from 'moment-timezone';

@Injectable()
export class CheckinService {
  constructor(
    @InjectRepository(Atividade)
    private readonly atividadeRepository: Repository<Atividade>,
    private readonly eventEmitter: EventEmitter2,
    @InjectRepository(QrCodeConfirmacaoPresenca)
    private readonly qrCodeConfirmacaoPresencaRepository: Repository<QrCodeConfirmacaoPresenca>,
    @InjectRepository(QrCodeSala)
    private readonly qrCodeSalaRepository: Repository<QrCodeSala>,
    @InjectRepository(QrCodeEstandePresenca)
    private readonly qrCodeEstandePresencaRepository: Repository<QrCodeEstandePresenca>,
    @InjectRepository(EventoEstandes)
    private readonly eventoEstandesRepository: Repository<EventoEstandes>,
    @InjectRepository(EventoParticipante)
    private readonly eventoParticipanteRepository: Repository<EventoParticipante>,
    private readonly appI18n: AppI18nService
  ) {}

  async confirmarPresencaQrCode(
    confirmarPresencaDto: ConfirmarPresencaAtividadeDto,
    participante: Participante
  ): Promise<{ message: string; atividadeId: string }> {
    const { code, eventoId } = confirmarPresencaDto;

    const qrCodeDaSala = await this.qrCodeSalaRepository.findOne({
      where: { code },
      relations: ['sala'],
    });

    if (!qrCodeDaSala) {
      throw new NotFoundException(
        this.appI18n.t('mobile.ATIVIDADE.QR_NAO_ENCONTRADO')
      );
    }

    const isParticipanteInscrito =
      await this.eventoParticipanteRepository.findOne({
        where: { eventoId, participanteId: participante.id },
      });

    if (!isParticipanteInscrito) {
      throw new BadRequestException(
        this.appI18n.t('mobile.EVENTO.PARTICIPANTE_NAO_INSCRITO')
      );
    }

    const agora = new Date();
    const limiteInicio = addMinutes(agora, 15);
    const limiteFim = addMinutes(agora, -30);

    const queryBuilder = this.atividadeRepository
      .createQueryBuilder('atividade')
      .leftJoinAndSelect('atividade.configuracoes', 'configuracoes')
      .where('atividade.lugarId = :salaId', { salaId: qrCodeDaSala.salaId })
      .andWhere('atividade.dataInicio <= :limiteInicio', { limiteInicio })
      .andWhere('atividade.dataFim >= :limiteFim', { limiteFim })
      .andWhere('atividade.eventoId = :eventoId', { eventoId })
      .orderBy('atividade.dataInicio', 'ASC');

    const atividadesAtuais = await queryBuilder.getMany();

    const atividadesComCheckinHabilitado = atividadesAtuais.filter(
      (atividade) => atividade.configuracoes?.checkin !== false
    );

    if (atividadesComCheckinHabilitado.length === 0) {
      throw new BadRequestException(
        this.appI18n.t('mobile.ATIVIDADE.NENHUMA_DISPONIVEL_CHECKIN')
      );
    }

    let atividadeParaCheckin: Atividade | null = null;

    for (const atividade of atividadesComCheckinHabilitado) {
      const presencaConfirmada =
        await this.qrCodeConfirmacaoPresencaRepository.findOne({
          where: {
            qrCodeId: qrCodeDaSala.id,
            atividadeId: atividade.id,
            participanteId: participante.id,
          },
        });

      if (!presencaConfirmada) {
        atividadeParaCheckin = atividade;
        break; // Realizar um por vez
      }
    }

    if (!atividadeParaCheckin) {
      throw new BadRequestException(
        this.appI18n.t('mobile.ATIVIDADE.PRESENCA_JA_CONFIRMADA')
      );
    }

    await this.qrCodeConfirmacaoPresencaRepository.save({
      qrCodeId: qrCodeDaSala.id,
      atividadeId: atividadeParaCheckin.id,
      participanteId: participante.id,
    });

    this.eventEmitter.emit('acao.participante', {
      participanteId: participante.id,
      acaoCategoria: ParticipanteAcaoCategoriaEnum.CheckinAtividade,
      entidadeId: atividadeParaCheckin.id,
      eventoId: atividadeParaCheckin.eventoId,
    });

    return {
      message: this.appI18n.t('mobile.ATIVIDADE.CHECKIN_SUCESSO_NOME', {
        args: { nome: atividadeParaCheckin.nome },
      }),
      atividadeId: atividadeParaCheckin.id,
    };
  }

  async confirmarPresencaEstandeQrCode(
    confirmarPresencaDto: ConfirmarPresencaEstandeDto,
    participante: Participante
  ): Promise<{ message: string; estandeId: string }> {
    // O "code" é o próprio ID do estande (UUID)
    const { code } = confirmarPresencaDto;

    const estande = await this.eventoEstandesRepository.findOne({
      where: { id: code, deletedAt: null },
      relations: ['datas'],
    });

    if (!estande) {
      throw new NotFoundException(
        this.appI18n.t('mobile.ESTANDE.QR_NAO_ENCONTRADO')
      );
    }

    const isParticipanteInscrito =
      await this.eventoParticipanteRepository.findOne({
        where: { eventoId: estande.eventoId, participanteId: participante.id },
      });

    if (!isParticipanteInscrito) {
      throw new BadRequestException(
        this.appI18n.t('mobile.EVENTO.PARTICIPANTE_NAO_INSCRITO')
      );
    }

    const hoje = moment().tz('America/Sao_Paulo').format('YYYY-MM-DD');

    // Verificar se a data de hoje está na lista de datas do estande
    const dataAtiva = estande.datas?.find(
      (d: EventoEstandesDatas) => d.data === hoje
    );

    if (!dataAtiva) {
      throw new BadRequestException(
        this.appI18n.t('mobile.ESTANDE.FORA_DO_HORARIO')
      );
    }

    // Verificar se o participante já visitou este estande
    const presencaExistente =
      await this.qrCodeEstandePresencaRepository.findOne({
        where: {
          estandeId: estande.id,
          participanteId: participante.id,
        },
      });

    if (presencaExistente) {
      throw new BadRequestException(
        this.appI18n.t('mobile.ESTANDE.PRESENCA_JA_CONFIRMADA')
      );
    }

    // Registrar a presença (sem qrCodeId — apenas estandeId + participanteId)
    await this.qrCodeEstandePresencaRepository.save({
      estandeId: estande.id,
      participanteId: participante.id,
    });

    // Disparar evento de gamificação
    this.eventEmitter.emit('acao.participante', {
      participanteId: participante.id,
      acaoCategoria: ParticipanteAcaoCategoriaEnum.CheckinEstande,
      entidadeId: estande.id,
      eventoId: estande.eventoId,
    });

    return {
      message: this.appI18n.t('mobile.ESTANDE.CHECKIN_SUCESSO_NOME', {
        args: { nome: estande.nome },
      }),
      estandeId: estande.id,
    };
  }
}
