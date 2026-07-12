import { Test, TestingModule } from '@nestjs/testing';
import { CheckinService } from './checkin.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { QrCodeConfirmacaoPresenca } from '../../core/entities/qrcode/qrcode_confirmacao_presenca';
import { QrCodeSala } from '../../core/entities/qrcode/qrcode_sala.entity';
import { QrCodeEstandePresenca } from '../../core/entities/qrcode/qrcode_estande_presenca.entity';
import { EventoEstandes } from '../../core/entities/evento/evento-estandes.entity';
import { EventoParticipante } from '../../core/entities/evento/evento-participante.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ConfirmarPresencaAtividadeDto } from './dto/confirmar-presenca-atividade.dto';
import { ConfirmarPresencaEstandeDto } from './dto/confirmar-presenca-estande.dto';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import * as moment from 'moment-timezone';

describe('CheckinService', () => {
  let service: CheckinService;
  let mockAtividadeRepository: any;
  let mockQrCodeConfirmacaoRepository: any;
  let mockQrCodeSalaRepository: any;
  let mockQrCodeEstandePresencaRepository: any;
  let mockEstandesRepository: any;
  let mockEventoParticipanteRepository: any;
  let mockEventEmitter: any;
  let mockAppI18nService: any;

  beforeEach(async () => {
    mockAtividadeRepository = {
      createQueryBuilder: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
    };

    mockQrCodeConfirmacaoRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
    };

    mockQrCodeSalaRepository = {
      findOne: jest.fn(),
    };

    mockQrCodeEstandePresencaRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
    };

    mockEstandesRepository = {
      findOne: jest.fn(),
    };

    mockEventoParticipanteRepository = {
      findOne: jest.fn(),
    };

    mockEventEmitter = {
      emit: jest.fn(),
    };

    mockAppI18nService = {
      t: jest.fn().mockImplementation((key: string, opts?: any) => key),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CheckinService,
        { provide: getRepositoryToken(Atividade), useValue: mockAtividadeRepository },
        { provide: getRepositoryToken(QrCodeConfirmacaoPresenca), useValue: mockQrCodeConfirmacaoRepository },
        { provide: getRepositoryToken(QrCodeSala), useValue: mockQrCodeSalaRepository },
        { provide: getRepositoryToken(QrCodeEstandePresenca), useValue: mockQrCodeEstandePresencaRepository },
        { provide: getRepositoryToken(EventoEstandes), useValue: mockEstandesRepository },
        { provide: getRepositoryToken(EventoParticipante), useValue: mockEventoParticipanteRepository },
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: AppI18nService, useValue: mockAppI18nService },
      ],
    }).compile();

    service = module.get<CheckinService>(CheckinService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ────────────────────────────────────────────────────────────────────────
  // confirmarPresencaQrCode (check-in de atividade via QR da sala)
  // ────────────────────────────────────────────────────────────────────────
  describe('confirmarPresencaQrCode', () => {
    it('deve confirmar presença com sucesso em uma atividade', async () => {
      const mockQrCodeSala = { id: 'qrDb1', code: 'CODE123', salaId: 'sala1', sala: { id: 'sala1' } };
      const mockAtividade = {
        id: 'a1',
        nome: 'Palestra de Teste',
        eventoId: 'e1',
        dataInicio: new Date(),
        dataFim: new Date(Date.now() + 3600000),
        lugar: { id: 'sala1' }
      };

      mockQrCodeSalaRepository.findOne.mockResolvedValue(mockQrCodeSala);
      mockAtividadeRepository.getMany.mockResolvedValue([mockAtividade]);
      mockQrCodeConfirmacaoRepository.findOne.mockResolvedValue(null);
      mockQrCodeConfirmacaoRepository.save.mockResolvedValue({});
      mockEventoParticipanteRepository.findOne.mockResolvedValue({ id: 'inscricao1' });

      const dto: ConfirmarPresencaAtividadeDto = { code: 'CODE123', eventoId: 'e1' };
      const result = await service.confirmarPresencaQrCode(dto, { id: 'p1' } as any);

      expect(result.message).toBe('mobile.ATIVIDADE.CHECKIN_SUCESSO_NOME');
      expect(result.atividadeId).toBe('a1');
      expect(mockEventEmitter.emit).toHaveBeenCalledTimes(1);
    });

    it('deve confirmar presença na próxima atividade disponível (um por vez)', async () => {
      const mockQrCodeSala = { id: 'qrDb1', code: 'CODE123', salaId: 'sala1', sala: { id: 'sala1' } };
      const mockAtividade1 = { id: 'a1', nome: 'Atividade A', eventoId: 'e1', dataInicio: new Date(), dataFim: new Date(Date.now() + 3600000) };
      const mockAtividade2 = { id: 'a2', nome: 'Atividade B', eventoId: 'e1', dataInicio: new Date(), dataFim: new Date(Date.now() + 3600000) };

      mockQrCodeSalaRepository.findOne.mockResolvedValue(mockQrCodeSala);
      mockAtividadeRepository.getMany.mockResolvedValue([mockAtividade1, mockAtividade2]);

      mockQrCodeConfirmacaoRepository.findOne
        .mockResolvedValueOnce({ id: 'presenca1' }) // Primeira já confirmada
        .mockResolvedValueOnce(null);                // Segunda ainda não
      mockEventoParticipanteRepository.findOne.mockResolvedValue({ id: 'inscricao1' });

      const dto: ConfirmarPresencaAtividadeDto = { code: 'CODE123', eventoId: 'e1' };
      const result = await service.confirmarPresencaQrCode(dto, { id: 'p1' } as any);

      expect(result.message).toBe('mobile.ATIVIDADE.CHECKIN_SUCESSO_NOME');
      expect(result.atividadeId).toBe('a2');
      expect(mockQrCodeConfirmacaoRepository.save).toHaveBeenCalledTimes(1);
      expect(mockEventEmitter.emit).toHaveBeenCalledTimes(1);
    });

    it('deve lançar BadRequestException se o participante não estiver inscrito no evento', async () => {
      const mockQrCodeSala = { id: 'qrDb1', code: 'CODE123', salaId: 'sala1', sala: { id: 'sala1' } };
      mockQrCodeSalaRepository.findOne.mockResolvedValue(mockQrCodeSala);
      mockEventoParticipanteRepository.findOne.mockResolvedValue(null);
      const dto: ConfirmarPresencaAtividadeDto = { code: 'CODE123', eventoId: 'e1' };

      await expect(service.confirmarPresencaQrCode(dto, { id: 'p1' } as any))
        .rejects.toThrow(new BadRequestException('mobile.EVENTO.PARTICIPANTE_NAO_INSCRITO'));
    });

    it('deve lançar NotFoundException se o código QR não for encontrado', async () => {
      mockQrCodeSalaRepository.findOne.mockResolvedValue(null);
      const dto: ConfirmarPresencaAtividadeDto = { code: 'WRONG', eventoId: 'e1' };

      await expect(service.confirmarPresencaQrCode(dto, { id: 'p1' } as any))
        .rejects.toThrow(new NotFoundException('mobile.ATIVIDADE.QR_NAO_ENCONTRADO'));
    });

    it('deve lançar BadRequestException se não houver atividade na sala no momento', async () => {
      const mockQrCodeSala = { id: 'qrDb1', code: 'CODE123', salaId: 'sala1' };
      mockQrCodeSalaRepository.findOne.mockResolvedValue(mockQrCodeSala);
      mockAtividadeRepository.getMany.mockResolvedValue([]);
      mockEventoParticipanteRepository.findOne.mockResolvedValue({ id: 'inscricao1' });

      const dto: ConfirmarPresencaAtividadeDto = { code: 'CODE123', eventoId: 'e1' };

      await expect(service.confirmarPresencaQrCode(dto, { id: 'p1' } as any))
        .rejects.toThrow(new BadRequestException('mobile.ATIVIDADE.NENHUMA_DISPONIVEL_CHECKIN'));
    });

    it('deve lançar BadRequestException se o participante já confirmou presença em todas as atividades', async () => {
      const mockQrCodeSala = { id: 'qrDb1', code: 'CODE123', salaId: 'sala1' };
      const mockAtividade = { id: 'a1', nome: 'Palestra', eventoId: 'e1', dataInicio: new Date(), dataFim: new Date(Date.now() + 3600000) };

      mockQrCodeSalaRepository.findOne.mockResolvedValue(mockQrCodeSala);
      mockAtividadeRepository.getMany.mockResolvedValue([mockAtividade]);
      mockQrCodeConfirmacaoRepository.findOne.mockResolvedValue({ id: 'presenca1' });
      mockEventoParticipanteRepository.findOne.mockResolvedValue({ id: 'inscricao1' });

      const dto: ConfirmarPresencaAtividadeDto = { code: 'CODE123', eventoId: 'e1' };

      await expect(service.confirmarPresencaQrCode(dto, { id: 'p1' } as any))
        .rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se a atividade estiver com check-in desabilitado', async () => {
      const mockQrCodeSala = { id: 'qrDb1', code: 'CODE123', salaId: 'sala1' };
      const mockAtividade = {
        id: 'a1',
        nome: 'Palestra',
        eventoId: 'e1',
        dataInicio: new Date(),
        dataFim: new Date(Date.now() + 3600000),
        configuracoes: { checkin: false }
      };

      mockQrCodeSalaRepository.findOne.mockResolvedValue(mockQrCodeSala);
      mockAtividadeRepository.getMany.mockResolvedValue([mockAtividade]);
      mockEventoParticipanteRepository.findOne.mockResolvedValue({ id: 'inscricao1' });

      const dto: ConfirmarPresencaAtividadeDto = { code: 'CODE123', eventoId: 'e1' };

      await expect(service.confirmarPresencaQrCode(dto, { id: 'p1' } as any))
        .rejects.toThrow(new BadRequestException('mobile.ATIVIDADE.NENHUMA_DISPONIVEL_CHECKIN'));
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // confirmarPresencaEstandeQrCode (check-in de estande via ID do estande)
  // ────────────────────────────────────────────────────────────────────────
  describe('confirmarPresencaEstandeQrCode', () => {
    const hoje = moment().tz('America/Sao_Paulo').format('YYYY-MM-DD');

    const mockEstande = {
      id: 'estande-uuid',
      nome: 'Estande XYZ',
      eventoId: 'e1',
      deletedAt: null,
      datas: [{ data: hoje }],
    };

    const dto: ConfirmarPresencaEstandeDto = { code: 'estande-uuid' };
    const participante = { id: 'p1' } as any;

    it('deve confirmar presença no estande com sucesso', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(mockEstande);
      mockEventoParticipanteRepository.findOne.mockResolvedValue({ id: 'inscricao1' });
      mockQrCodeEstandePresencaRepository.findOne.mockResolvedValue(null);
      mockQrCodeEstandePresencaRepository.save.mockResolvedValue({});

      const result = await service.confirmarPresencaEstandeQrCode(dto, participante);

      expect(result.message).toBe('mobile.ESTANDE.CHECKIN_SUCESSO_NOME');
      expect(result.estandeId).toBe(mockEstande.id);
      expect(mockQrCodeEstandePresencaRepository.save).toHaveBeenCalledWith({
        estandeId: mockEstande.id,
        participanteId: participante.id,
      });
      expect(mockEventEmitter.emit).toHaveBeenCalledWith('acao.participante', expect.objectContaining({
        participanteId: participante.id,
        entidadeId: mockEstande.id,
        eventoId: mockEstande.eventoId,
      }));
    });

    it('deve lançar BadRequestException se o participante não estiver inscrito no evento do estande', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(mockEstande);
      mockEventoParticipanteRepository.findOne.mockResolvedValue(null);

      await expect(service.confirmarPresencaEstandeQrCode(dto, participante))
        .rejects.toThrow(new BadRequestException('mobile.EVENTO.PARTICIPANTE_NAO_INSCRITO'));
    });

    it('deve lançar NotFoundException se o estande não for encontrado pelo ID', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(null);

      await expect(service.confirmarPresencaEstandeQrCode({ code: 'id-invalido' }, participante))
        .rejects.toThrow(new NotFoundException('mobile.ESTANDE.QR_NAO_ENCONTRADO'));
    });

    it('deve lançar BadRequestException se o estande estiver fora do dia ativo', async () => {
      const estandeForaDoDia = {
        ...mockEstande,
        datas: [{ data: '1999-01-01' }],
      };
      mockEstandesRepository.findOne.mockResolvedValue(estandeForaDoDia);
      mockEventoParticipanteRepository.findOne.mockResolvedValue({ id: 'inscricao1' });

      await expect(service.confirmarPresencaEstandeQrCode(dto, participante))
        .rejects.toThrow(new BadRequestException('mobile.ESTANDE.FORA_DO_HORARIO'));
    });

    it('deve lançar BadRequestException se o estande não tiver datas cadastradas', async () => {
      mockEstandesRepository.findOne.mockResolvedValue({ ...mockEstande, datas: [] });
      mockEventoParticipanteRepository.findOne.mockResolvedValue({ id: 'inscricao1' });

      await expect(service.confirmarPresencaEstandeQrCode(dto, participante))
        .rejects.toThrow(new BadRequestException('mobile.ESTANDE.FORA_DO_HORARIO'));
    });

    it('deve lançar BadRequestException se o participante já fez check-in no estande', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(mockEstande);
      mockEventoParticipanteRepository.findOne.mockResolvedValue({ id: 'inscricao1' });
      mockQrCodeEstandePresencaRepository.findOne.mockResolvedValue({ id: 'presenca1' });

      await expect(service.confirmarPresencaEstandeQrCode(dto, participante))
        .rejects.toThrow(new BadRequestException('mobile.ESTANDE.PRESENCA_JA_CONFIRMADA'));
    });

    it('não deve emitir evento de gamificação se o check-in falhar', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(null);

      await expect(service.confirmarPresencaEstandeQrCode(dto, participante))
        .rejects.toThrow(NotFoundException);
      expect(mockEventEmitter.emit).not.toHaveBeenCalled();
    });
  });
});
