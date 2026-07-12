import { Test, TestingModule } from '@nestjs/testing';
import { OperacionalService } from './operacional.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Evento } from '../../core/entities/evento/evento.entity';
import { EventoComentarios } from '../../core/entities/evento/evento-comentarios.entity';
import { AtividadeConfiguracoes } from '../../core/entities/atividade/atividade-configuracoes';
import { MissaoParticipante } from '../../core/entities/gamificacao/missao-participante.entity';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { QrCodeConfirmacaoPresenca } from '../../core/entities/qrcode/qrcode_confirmacao_presenca';
import { Participante } from '../../core/entities/participante/participante.entity';
import { CryptoService } from '../../core/modules/crypto/crypto.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BadRequestException } from '@nestjs/common';
import { CumprirMissoesParticipanteDTO } from './dto/cumprir-missoes-dia.dto';
import { AtribuiMissoesParticipanteDTO } from './dto/atribui-missoes-participante.dto';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

describe('OperacionalService', () => {
  let service: OperacionalService;
  let mockEventoRepository: any;
  let mockEventoComentariosRepository: any;
  let mockMissaoParticipanteRepository: any;
  let mockAtividadeRepository: any;
  let mockQrCodeConfirmacaoRepository: any;
  let mockParticipanteRepository: any;
  let mockCryptoService: any;
  let mockEventEmitter: any;
  let mockAppI18nService: any;

  beforeEach(async () => {
    mockEventoRepository = {
      findOne: jest.fn(),
    };
    mockEventoComentariosRepository = {
      find: jest.fn(),
    };
    mockMissaoParticipanteRepository = {
      find: jest.fn(),
      save: jest.fn(),
    };
    mockAtividadeRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
    };
    mockQrCodeConfirmacaoRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
    };
    mockParticipanteRepository = {
      findOne: jest.fn(),
    };
    mockCryptoService = {
      criptografaMaoDupla: jest.fn().mockReturnValue('encrypted'),
    };
    mockEventEmitter = {
      emit: jest.fn(),
    };
    mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };



    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OperacionalService,
        {
          provide: getRepositoryToken(Evento),
          useValue: mockEventoRepository,
        },
        {
          provide: getRepositoryToken(EventoComentarios),
          useValue: mockEventoComentariosRepository,
        },
        {
          provide: getRepositoryToken(MissaoParticipante),
          useValue: mockMissaoParticipanteRepository,
        },
        {
          provide: getRepositoryToken(Atividade),
          useValue: mockAtividadeRepository,
        },
        {
          provide: getRepositoryToken(QrCodeConfirmacaoPresenca),
          useValue: mockQrCodeConfirmacaoRepository,
        },
        {
          provide: getRepositoryToken(Participante),
          useValue: mockParticipanteRepository,
        },
        {
          provide: CryptoService,
          useValue: mockCryptoService,
        },
        {
          provide: EventEmitter2,
          useValue: mockEventEmitter,
        },
        {
          provide: AppI18nService,
          useValue: mockAppI18nService,
        },
      ],
    }).compile();

    service = module.get<OperacionalService>(OperacionalService);
  });

  describe('cumprirMissoesParticipante', () => {
    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.cumprirMissoesParticipante(new CumprirMissoesParticipanteDTO())
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se participante não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        gamificacoes: [{}],
      });
      mockParticipanteRepository.findOne.mockResolvedValue(null);

      await expect(
        service.cumprirMissoesParticipante(new CumprirMissoesParticipanteDTO())
      ).rejects.toThrow(BadRequestException);
    });

    it('deve cumprir missões com sucesso', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        gamificacoes: [{}],
      });
      mockParticipanteRepository.findOne.mockResolvedValue({ id: 'part1' });
      mockMissaoParticipanteRepository.find.mockResolvedValue([
        { id: 'missaop1', missao: { n: 1 } },
      ]);
      mockMissaoParticipanteRepository.save.mockResolvedValue({});

      const result = await service.cumprirMissoesParticipante({
        eventoId: 'evento1',
        email: 'test@test.com',
      });

      expect(result).toBe('web.OPERACIONAL.MISSOES_CONCLUIDAS_SUCESSO');
      expect(mockMissaoParticipanteRepository.save).toHaveBeenCalled();
      expect(mockEventEmitter.emit).toHaveBeenCalled();
    });

    it('deve lançar exceção se nenhuma gamificação encontrada', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        gamificacoes: [],
      });

      await expect(
        service.cumprirMissoesParticipante(new CumprirMissoesParticipanteDTO())
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('cumprirTodasMissoesParticipante', () => {
    it('deve cumprir todas as missões com sucesso', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        gamificacoes: [{}],
      });
      mockParticipanteRepository.findOne.mockResolvedValue({ id: 'part1' });
      mockMissaoParticipanteRepository.find.mockResolvedValue([
        { id: 'missaop1', missao: { n: 1 } },
      ]);
      mockMissaoParticipanteRepository.save.mockResolvedValue({});

      const result = await service.cumprirTodasMissoesParticipante({
        eventoId: 'evento1',
        email: 'test@test.com',
      });

      expect(result).toBe('web.OPERACIONAL.MISSOES_CONCLUIDAS_SUCESSO');
      expect(mockMissaoParticipanteRepository.save).toHaveBeenCalled();
    });
  });

  describe('atribuiMissoesParticipante', () => {
    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.atribuiMissoesParticipante(new AtribuiMissoesParticipanteDTO())
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se nenhuma gamificação encontrada', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        gamificacoes: [],
      });

      await expect(
        service.atribuiMissoesParticipante(new AtribuiMissoesParticipanteDTO())
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se evento não tem participantes', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        gamificacoes: [{}],
        participantes: [],
      });

      await expect(
        service.atribuiMissoesParticipante(new AtribuiMissoesParticipanteDTO())
      ).rejects.toThrow(BadRequestException);
    });

    it('deve atribuir missões com sucesso', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        gamificacoes: [{}],
        participantes: [{ participante: { id: 'part1' } }],
      });

      const result = await service.atribuiMissoesParticipante({
        eventoId: 'evento1',
      });

      expect(result).toBe('web.OPERACIONAL.MISSOES_ATRIBUIDAS_SUCESSO');
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'participante.missoes',
        expect.any(Object)
      );
    });
  });

  describe('checkinManual', () => {
    it('deve lançar exceção se atividade não encontrada', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue(null);
      await expect(
        service.checkinManual({
          atividadeId: 'atv1',
          participanteEmail: 'email',
          needRefreshMission: false,
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se checkin já realizado', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue({
        id: 'atv1',
        lugar: { qrCodeSala: { id: 'qr1' } },
      });
      mockParticipanteRepository.findOne.mockResolvedValue({ id: 'part1' });
      mockQrCodeConfirmacaoRepository.findOne.mockResolvedValue({ id: 'chk1' });

      await expect(
        service.checkinManual({
          atividadeId: 'atv1',
          participanteEmail: 'email',
          needRefreshMission: false,
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('deve realizar checkin com sucesso', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue({
        id: 'atv1',
        lugar: { qrCodeSala: { id: 'qr1' } },
      });
      mockParticipanteRepository.findOne.mockResolvedValue({ id: 'part1' });
      mockQrCodeConfirmacaoRepository.findOne.mockResolvedValue(null);
      mockQrCodeConfirmacaoRepository.save.mockResolvedValue({});

      const result = await service.checkinManual({
        atividadeId: 'atv1',
        participanteEmail: 'email',
        needRefreshMission: true,
      });

      expect(result).toBe('web.OPERACIONAL.CHECKIN_REALIZADO_SUCESSO');
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'acao.participante',
        expect.any(Object)
      );
    });
  });

  describe('atualizaConfiguracoes', () => {
    it('deve atualizar configurações', async () => {
      const configSaveMock = jest.fn();
      mockAtividadeRepository.find.mockResolvedValue([
        {
          id: 'atv1',
          configuracoes: {
            save: configSaveMock,
          },
        },
      ]);

      const result = await service.atualizaConfiguracoes('evento1', {
        checkin: true,
        perguntar: true,
      });
      expect(result).toBe('web.OPERACIONAL.ATIVIDADES_ATUALIZADAS_SUCESSO');
      expect(configSaveMock).toHaveBeenCalled();
    });

    it('deve criar nova configuração se não existir', async () => {
      mockAtividadeRepository.find.mockResolvedValue([
        {
          id: 'atv1',
          configuracoes: null,
        },
      ]);
      const saveSpy = jest
        .spyOn(AtividadeConfiguracoes.prototype, 'save')
        .mockResolvedValue({} as any);

      const result = await service.atualizaConfiguracoes('evento1', {
        checkin: true,
        perguntar: true,
      });

      expect(result).toBe('web.OPERACIONAL.ATIVIDADES_ATUALIZADAS_SUCESSO');
      expect(saveSpy).toHaveBeenCalled();
    });
  });

  describe('encontrarComentarios', () => {
    it('deve retornar comentários', async () => {
      mockEventoComentariosRepository.find.mockResolvedValue([]);
      const result = await service.encontrarComentarios();
      expect(result).toEqual([]);
    });
  });
});
