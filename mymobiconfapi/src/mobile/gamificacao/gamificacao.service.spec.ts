import { Test, TestingModule } from '@nestjs/testing';
import { GamificacaoService } from './gamificacao.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { MissaoParticipante } from '../../core/entities/gamificacao/missao-participante.entity';
import { Evento } from '../../core/entities/evento/evento.entity';
import { NumeroSorteio } from '../../core/entities/gamificacao/numero-sorteio.entity';
import { BadRequestException } from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { GamificacaoService as CoreGamificacaoService } from '../../core/modules/gamificacao/gamificacao.service';
import { Participante } from '../../core/entities/participante/participante.entity';

describe('GamificacaoService', () => {
  let service: GamificacaoService;
  let mockMissaoParticipanteRepository: any;
  let mockEventoRepository: any;
  let mockNumeroSorteioRepository: any;
  let mockParticipanteRepository: any;
  let mockCoreGamificacaoService: any;
  let mockAppI18nService: any;

  beforeEach(async () => {
    mockMissaoParticipanteRepository = {
      createQueryBuilder: jest.fn(),
    };
    mockEventoRepository = {
      findOne: jest.fn(),
    };
    mockNumeroSorteioRepository = {
      findOneBy: jest.fn(),
    };
    mockParticipanteRepository = {
      findOneBy: jest.fn(),
    };
    mockCoreGamificacaoService = {
      gerarMissoesParaParticipante: jest.fn(),
    };
    mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };



    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GamificacaoService,
        {
          provide: getRepositoryToken(MissaoParticipante),
          useValue: mockMissaoParticipanteRepository,
        },
        { provide: getRepositoryToken(Evento), useValue: mockEventoRepository },
        {
          provide: getRepositoryToken(NumeroSorteio),
          useValue: mockNumeroSorteioRepository,
        },
        {
          provide: getRepositoryToken(Participante),
          useValue: mockParticipanteRepository,
        },
        {
          provide: CoreGamificacaoService,
          useValue: mockCoreGamificacaoService,
        },
        { provide: AppI18nService, useValue: mockAppI18nService },
      ],
    }).compile();

    service = module.get<GamificacaoService>(GamificacaoService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('obtemGamificacaoParticipante', () => {
    const participanteId = 'participante1';
    const eventoId = 'evento1';

    it('deve lançar exceção se o evento não existir', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.obtemGamificacaoParticipante(participanteId, eventoId)
      ).rejects.toThrow(new BadRequestException('mobile.GAMIFICACAO.EVENTO_NAO_EXISTE'));
    });

    it('deve retornar os resultados esperados se o evento não possuir gamificação', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: eventoId,
        gamificacoes: [],
      });

      const result = await service.obtemGamificacaoParticipante(participanteId, eventoId);
      expect(result).toEqual({
        temGamificacao: false,
        gamificacao: null,
        missoesParticipante: null,
        numero: null,
      });
    });

    it('deve realizar self-healing quando não houver missões e retornar sucesso', async () => {
        const gamificacao = { id: 'gamificacao1', nome: 'Gamificação Teste' };
        const eventoMock = {
          id: eventoId,
          gamificacoes: [gamificacao],
        };
        const participanteMock = { id: participanteId };
  
        // Primeira chamada retorna vazio
        const fakeQBEmpty = {
          innerJoinAndSelect: jest.fn().mockReturnThis(),
          where: jest.fn().mockReturnThis(),
          andWhere: jest.fn().mockReturnThis(),
          orderBy: jest.fn().mockReturnThis(),
          addOrderBy: jest.fn().mockReturnThis(),
          getMany: jest.fn().mockResolvedValue([]),
        };

        // Segunda chamada (Retry) retorna missões
        const fakeQBRetry = {
            innerJoinAndSelect: jest.fn().mockReturnThis(),
            where: jest.fn().mockReturnThis(),
            andWhere: jest.fn().mockReturnThis(),
            orderBy: jest.fn().mockReturnThis(),
            addOrderBy: jest.fn().mockReturnThis(),
            getMany: jest.fn().mockResolvedValue(['missao1', 'missao2']),
        };
  
        // Mock chain
        mockMissaoParticipanteRepository.createQueryBuilder
            .mockReturnValueOnce(fakeQBEmpty)
            .mockReturnValueOnce(fakeQBRetry);

        mockEventoRepository.findOne.mockResolvedValue(eventoMock);
        mockParticipanteRepository.findOneBy.mockResolvedValue(participanteMock);
        mockCoreGamificacaoService.gerarMissoesParaParticipante.mockResolvedValue(undefined);
        mockNumeroSorteioRepository.findOneBy.mockResolvedValue({ numero: 42 });
  
        const result = await service.obtemGamificacaoParticipante(
          participanteId,
          eventoId
        );
  
        expect(mockParticipanteRepository.findOneBy).toHaveBeenCalledWith({ id: participanteId });
        expect(mockCoreGamificacaoService.gerarMissoesParaParticipante).toHaveBeenCalledWith(eventoId, participanteMock);
        
        expect(result).toEqual({
          temGamificacao: true,
          gamificacao: expect.any(Object),
          missoesParticipante: ['missao1', 'missao2'],
          numero: 42,
        });
      });

    it('deve retornar gamificação, missões e número quando o número de sorteio existir', async () => {
      const gamificacao = { id: 'gamificacao1', nome: 'Gamificação Teste' };
      const eventoMock = {
        id: eventoId,
        gamificacoes: [gamificacao],
      };

      const fakeQB = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(['missao1', 'missao2']),
      };

      mockMissaoParticipanteRepository.createQueryBuilder.mockReturnValue(
        fakeQB
      );
      mockEventoRepository.findOne.mockResolvedValue(eventoMock);
      mockNumeroSorteioRepository.findOneBy.mockResolvedValue({ numero: 42 });

      const result = await service.obtemGamificacaoParticipante(
        participanteId,
        eventoId
      );

      expect(result).toEqual({
        temGamificacao: true,
        gamificacao: expect.any(Object),
        missoesParticipante: ['missao1', 'missao2'],
        numero: 42,
      });
    });

    it('deve retornar gamificação, missões e número como null quando não encontrar número de sorteio', async () => {
      const gamificacao = { id: 'gamificacao1', nome: 'Gamificação Teste' };
      const eventoMock = {
        id: eventoId,
        gamificacoes: [gamificacao],
      };

      const fakeQB = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(['missao1']),
      };

      mockMissaoParticipanteRepository.createQueryBuilder.mockReturnValue(
        fakeQB
      );
      mockEventoRepository.findOne.mockResolvedValue(eventoMock);
      mockNumeroSorteioRepository.findOneBy.mockResolvedValue(null);

      const result = await service.obtemGamificacaoParticipante(
        participanteId,
        eventoId
      );

      expect(result).toEqual({
        temGamificacao: true,
        gamificacao: expect.any(Object), 
        missoesParticipante: ['missao1'],
        numero: null,
      });
    });
  });
});
