import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { QuestionarioPerguntas } from 'src/core/entities/questionario/questionario-perguntas.entity';
import { QuestionarioRespostaParticipante } from 'src/core/entities/questionario/questionario-resposta-participante.entity';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { QrCodeConfirmacaoPresenca } from 'src/core/entities/qrcode/qrcode_confirmacao_presenca';
import { QrCodeEstandePresenca } from 'src/core/entities/qrcode/qrcode_estande_presenca.entity';
import { EventoParticipante } from 'src/core/entities/evento/evento-participante.entity';
import { ParticipanteDados } from 'src/core/entities/participante/participante-dados.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { EstatisticaService } from '../estatisticas/estatisticas.service';
import { ComentariosService } from '../comentarios/comentarios.service';
import { RelatorioService } from './relatorio.service';
import { QuestionarioRelatorioService } from './services/questionario-relatorio.service';
import { EstatisticaEventoRelatorioService } from './services/estatisticas-evento-relatorio.service';
import { ComentariosEventoRelatorioService } from './services/comentarios-evento-relatorio.service';
import { RelatorioCoreService } from './services/relatorio-core.service';
import { EventoEstandes } from 'src/core/entities/evento/evento-estandes.entity';
import { AppI18nService } from 'src/core/i18n/app-i18n.service';

describe('RelatorioService', () => {
  let service: RelatorioService;
  let mockQuestionarioRelatorioService: any;
  let mockEstatisticaEventoRelatorioService: any;
  let mockComentariosEventoRelatorioService: any;
  let mockRelatorioCoreService: any;
  let mockCryptoService: any;
  let mockEstatisticaService: any;
  let mockComentariosService: any;
  let mockAppI18n: any;
  let mockQuestionarioRepository: any;
  let mockPerguntaRepository: any;
  let mockRespostaRepository: any;
  let mockEventoRepository: any;
  let mockAtividadeRepository: any;
  let mockQrCodeConfirmacaoRepository: any;
  let mockQrCodeEstandePresencaRepository: any;
  let mockEventoEstandesRepository: any;
  let mockEventoParticipanteRepository: any;
  let mockParticipanteDadosRepository: any;

  beforeEach(async () => {
    mockQuestionarioRelatorioService = {
      gerarPdfRelatorioQuestionario: jest.fn().mockResolvedValue(Buffer.from('pdf-questionario')),
    };
    mockEstatisticaEventoRelatorioService = {
      gerarPdfRelatorioEstatisticaEvento: jest.fn().mockResolvedValue(Buffer.from('pdf-estatistica')),
    };
    mockComentariosEventoRelatorioService = {
      gerarPdfRelatorioComentarios: jest.fn().mockResolvedValue(Buffer.from('pdf-comentarios')),
    };
    mockRelatorioCoreService = {
      gerarRelatorio: jest.fn().mockResolvedValue(Buffer.from('pdf-ranking')),
    };
    mockCryptoService = {
      descriptografaMaoDupla: jest.fn((val) => val),
    };
    mockEstatisticaService = {
      getEstatisticasGeraisEvento: jest.fn(),
      getEstatisticasEvento: jest.fn(),
    };
    mockComentariosService = {
      encontrarTodosComentariosEvento: jest.fn(),
    };
    mockAppI18n = {
      t: jest.fn((key) => key),
    };

    mockQuestionarioRepository = {
      findOne: jest.fn(),
    };
    mockPerguntaRepository = {
      find: jest.fn(),
    };
    mockRespostaRepository = {
      createQueryBuilder: jest.fn(),
    };
    mockEventoRepository = {
      findOne: jest.fn(),
    };
    mockAtividadeRepository = {
      find: jest.fn(),
    };
    mockQrCodeConfirmacaoRepository = {
      createQueryBuilder: jest.fn(),
    };
    mockQrCodeEstandePresencaRepository = {
      createQueryBuilder: jest.fn(),
    };
    mockEventoEstandesRepository = {
      createQueryBuilder: jest.fn(),
    };
    mockEventoParticipanteRepository = {
      find: jest.fn(),
    };
    mockParticipanteDadosRepository = {
      find: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RelatorioService,
        { provide: QuestionarioRelatorioService, useValue: mockQuestionarioRelatorioService },
        { provide: EstatisticaEventoRelatorioService, useValue: mockEstatisticaEventoRelatorioService },
        { provide: ComentariosEventoRelatorioService, useValue: mockComentariosEventoRelatorioService },
        { provide: RelatorioCoreService, useValue: mockRelatorioCoreService },
        { provide: CryptoService, useValue: mockCryptoService },
        { provide: EstatisticaService, useValue: mockEstatisticaService },
        { provide: ComentariosService, useValue: mockComentariosService },
        { provide: AppI18nService, useValue: mockAppI18n },
        { provide: getRepositoryToken(Questionario), useValue: mockQuestionarioRepository },
        { provide: getRepositoryToken(QuestionarioPerguntas), useValue: mockPerguntaRepository },
        { provide: getRepositoryToken(QuestionarioRespostaParticipante), useValue: mockRespostaRepository },
        { provide: getRepositoryToken(Evento), useValue: mockEventoRepository },
        { provide: getRepositoryToken(Atividade), useValue: mockAtividadeRepository },
        { provide: getRepositoryToken(QrCodeConfirmacaoPresenca), useValue: mockQrCodeConfirmacaoRepository },
        { provide: getRepositoryToken(QrCodeEstandePresenca), useValue: mockQrCodeEstandePresencaRepository },
        { provide: getRepositoryToken(EventoEstandes), useValue: mockEventoEstandesRepository },
        { provide: getRepositoryToken(EventoParticipante), useValue: mockEventoParticipanteRepository },
        { provide: getRepositoryToken(ParticipanteDados), useValue: mockParticipanteDadosRepository },
      ],
    }).compile();

    service = module.get<RelatorioService>(RelatorioService);
  });

  it('deve ser definido', () => {
    expect(service).toBeDefined();
  });

  describe('streamTabelaQuestionarioCSV', () => {
    const mockRes = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    };
    const mockOrganizador = { clienteId: 'c1' } as any;

    it('deve lançar NotFoundException se questionário não existir', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue(null);
      await expect(service.streamTabelaQuestionarioCSV('q1', mockOrganizador, mockRes)).rejects.toThrow(NotFoundException);
    });

    it('deve lançar BadRequestException se cliente não tiver acesso', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue({ id: 'q1', evento: { clienteId: 'c2' } });
      await expect(service.streamTabelaQuestionarioCSV('q1', mockOrganizador, mockRes)).rejects.toThrow(BadRequestException);
    });

    it('deve escrever CSV corretamente no happy path', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue({ id: 'q1', nome: 'Quest 1', evento: { clienteId: 'c1' } });
      mockPerguntaRepository.find.mockResolvedValue([{ id: 'p1', pergunta: 'P1' }]);
      
      const mockQueryBuilder = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([
          {
            participante: { id: 'part1' },
            perguntaId: 'p1',
            resposta: 'R1'
          }
        ]),
      };
      mockRespostaRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      await service.streamTabelaQuestionarioCSV('q1', mockOrganizador, mockRes);

      expect(mockRes.setHeader).toHaveBeenCalledWith('Content-Type', 'text/csv');
      expect(mockRes.write).toHaveBeenCalled();
      expect(mockRes.end).toHaveBeenCalled();
    });
  });

  describe('streamEstatisticasAtividadesCSV', () => {
    const mockRes = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    };
    const mockOrganizador = { clienteId: 'c1' } as any;

    it('deve lançar NotFoundException se não houver atividades', async () => {
      mockEstatisticaService.getEstatisticasGeraisEvento.mockResolvedValue({ atividadesDados: [] });
      await expect(service.streamEstatisticasAtividadesCSV('e1', mockOrganizador, mockRes)).rejects.toThrow(NotFoundException);
    });

    it('deve escrever CSV corretamente no happy path', async () => {
      mockEstatisticaService.getEstatisticasGeraisEvento.mockResolvedValue({
        nomeEvento: 'Ev 1',
        atividadesDados: [
          {
            id: 'a1',
            nome: 'Ativ 1',
            dataInicio: new Date().toISOString(),
            totalParticipacoes: 10,
            totalCheckins: 5,
            totalPerguntas: 2,
            totalPerguntasLidas: 1
          }
        ]
      });

      await service.streamEstatisticasAtividadesCSV('e1', mockOrganizador, mockRes);

      expect(mockRes.setHeader).toHaveBeenCalledWith('Content-Type', 'text/csv');
      expect(mockRes.write).toHaveBeenCalled();
      expect(mockRes.end).toHaveBeenCalled();
    });
  });

  describe('streamEstatisticasGeraisEventoCSV', () => {
    const mockRes = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    };
    const mockOrganizador = { clienteId: 'c1' } as any;

    it('deve escrever CSV corretamente no happy path', async () => {
      mockEstatisticaService.getEstatisticasGeraisEvento.mockResolvedValue({
        nomeEvento: 'Ev 1',
        totalParticipantes: { total: 100 },
        totalAtividades: 10,
        totalPatrocinadores: 5,
        totalNoticias: 2,
        totalCheckins: 80,
        totalAtividadesAgenda: 60,
        respostasTotaisQuestionarios: 50,
        totalComentarios: 20,
        totalPerguntas: 15,
        totalPerguntasLidas: 10,
        totalMissoes: 30,
        totalMissoesCumpridas: 25,
      });

      await service.streamEstatisticasGeraisEventoCSV('e1', mockOrganizador, mockRes);

      expect(mockRes.setHeader).toHaveBeenCalledWith('Content-Type', 'text/csv');
      expect(mockRes.write).toHaveBeenCalled();
      expect(mockRes.end).toHaveBeenCalled();
    });
  });

  describe('streamCheckinsRealizadosCSV', () => {
    const mockRes = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    };
    const mockOrganizador = { clienteId: 'c1' } as any;

    it('deve lançar NotFoundException se evento não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(service.streamCheckinsRealizadosCSV('e1', mockOrganizador, mockRes)).rejects.toThrow(NotFoundException);
    });

    it('deve escrever CSV corretamente no happy path', async () => {
      mockEventoRepository.findOne.mockResolvedValue({ id: 'e1', nome: 'Ev 1' });
      
      const mockQueryBuilder = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(1),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([
          {
            atividade: { nome: 'A1', dataInicio: new Date(), dataFim: new Date() },
            usuariosConfirmado: { dados: { nome: 'User 1', email: 'user@test.com' } }
          }
        ]),
      };
      mockQrCodeConfirmacaoRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      await service.streamCheckinsRealizadosCSV('e1', mockOrganizador, mockRes);

      expect(mockRes.setHeader).toHaveBeenCalledWith('Content-Type', 'text/csv');
      expect(mockRes.write).toHaveBeenCalled();
      expect(mockRes.end).toHaveBeenCalled();
    });
  });

  describe('streamCheckinsEstandesCSV', () => {
    const mockRes = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    };
    const mockOrganizador = { clienteId: 'c1' } as any;

    it('deve lançar NotFoundException se evento não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(service.streamCheckinsEstandesCSV('e1', mockOrganizador, mockRes)).rejects.toThrow(NotFoundException);
    });

    it('deve escrever CSV corretamente no happy path', async () => {
      mockEventoRepository.findOne.mockResolvedValue({ id: 'e1', nome: 'Ev 1' });
      
      const mockQueryBuilder = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(1),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([
          {
            estande: { nome: 'Estande 1' },
            participante: { dados: { nome: 'User 1', email: 'user@test.com' } },
            createdAt: new Date(),
          }
        ]),
      };
      mockQrCodeEstandePresencaRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      await service.streamCheckinsEstandesCSV('e1', mockOrganizador, mockRes);

      expect(mockRes.setHeader).toHaveBeenCalledWith('Content-Type', 'text/csv');
      expect(mockRes.write).toHaveBeenCalled();
      expect(mockRes.end).toHaveBeenCalled();
    });
  });

  describe('streamComentariosPivotCSV', () => {
    const mockRes = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    };
    const mockOrganizador = { clienteId: 'c1' } as any;

    it('deve lançar NotFoundException se evento não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(service.streamComentariosPivotCSV('e1', mockOrganizador, mockRes)).rejects.toThrow(NotFoundException);
    });

    it('deve escrever CSV corretamente no happy path', async () => {
      mockEventoRepository.findOne.mockResolvedValue({ id: 'e1', nome: 'Ev 1' });
      mockComentariosService.encontrarTodosComentariosEvento.mockResolvedValue([
        { createdAt: new Date(), mensagem: 'M1' }
      ]);

      await service.streamComentariosPivotCSV('e1', mockOrganizador, mockRes);

      expect(mockRes.setHeader).toHaveBeenCalledWith('Content-Type', 'text/csv; charset=utf-8');
      expect(mockRes.write).toHaveBeenCalled();
      expect(mockRes.end).toHaveBeenCalled();
    });
  });

  describe('gerarPdfRelatorioQuestionario', () => {
    it('deve chamar o serviço de relatório de questionário', async () => {
      const result = await service.gerarPdfRelatorioQuestionario('q1', 'c1');
      expect(result).toEqual(Buffer.from('pdf-questionario'));
      expect(mockQuestionarioRelatorioService.gerarPdfRelatorioQuestionario).toHaveBeenCalledWith('q1', 'c1');
    });
  });

  describe('gerarPdfRelatorioEstatisticaEvento', () => {
    it('deve chamar o serviço de relatório de estatística de evento', async () => {
      const result = await service.gerarPdfRelatorioEstatisticaEvento('e1', 'c1');
      expect(result).toEqual(Buffer.from('pdf-estatistica'));
      expect(mockEstatisticaEventoRelatorioService.gerarPdfRelatorioEstatisticaEvento).toHaveBeenCalledWith('e1', 'c1');
    });
  });

  describe('gerarPdfRelatorioComentarios', () => {
    it('deve chamar o serviço de relatório de comentários', async () => {
      const result = await service.gerarPdfRelatorioComentarios('e1', 'c1');
      expect(result).toEqual(Buffer.from('pdf-comentarios'));
      expect(mockComentariosEventoRelatorioService.gerarPdfRelatorioComentarios).toHaveBeenCalledWith('e1', 'c1');
    });
  });

  describe('gerarPdfRankingEstandes', () => {
    it('deve lançar NotFoundException se evento não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(service.gerarPdfRankingEstandes('e1', 'c1')).rejects.toThrow(NotFoundException);
    });

    it('deve chamar o relatorioCore e gerar PDF com sucesso', async () => {
      mockEventoRepository.findOne.mockResolvedValue({ id: 'e1', nome: 'Ev 1' });
      
      const mockQueryBuilder = {
        leftJoin: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        addGroupBy: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([
          { id: 'est1', nome: 'Estande 1', totalVisitas: '10' }
        ]),
      };
      mockEventoEstandesRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.gerarPdfRankingEstandes('e1', 'c1');
      expect(result).toEqual(Buffer.from('pdf-ranking'));
      expect(mockRelatorioCoreService.gerarRelatorio).toHaveBeenCalled();
    });
  });
});
