import { Test, TestingModule } from '@nestjs/testing';
import { EstandesService } from './estandes.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventoEstandes } from 'src/core/entities/evento/evento-estandes.entity';
import { QrCodeEstandePresenca } from 'src/core/entities/qrcode/qrcode_estande_presenca.entity';

describe('EstandesService', () => {
  let service: EstandesService;
  let mockEstandesRepository: any;
  let mockQrCodeEstandePresencaRepository: any;

  beforeEach(async () => {
    const createMockQueryBuilder = (result: any = []) => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      loadRelationCountAndMap: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue(result),
    });

    mockEstandesRepository = {
      createQueryBuilder: jest.fn(),
    };

    mockQrCodeEstandePresencaRepository = {
      find: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EstandesService,
        {
          provide: getRepositoryToken(EventoEstandes),
          useValue: mockEstandesRepository,
        },
        {
          provide: getRepositoryToken(QrCodeEstandePresenca),
          useValue: mockQrCodeEstandePresencaRepository,
        },
      ],
    }).compile();

    service = module.get<EstandesService>(EstandesService);
  });

  it('deve ser definido', () => {
    expect(service).toBeDefined();
  });

  describe('encontrarPorEvento', () => {
    it('deve retornar a lista de estandes do evento com o flag visitado', async () => {
      const mockEstandes = [{ id: 'est-1', nome: 'Estande A', visitadoCount: 1 }];
      const mockPresencas = [{ estandeId: 'est-1' }];
      
      const qb = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        loadRelationCountAndMap: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(mockEstandes),
      };
      mockEstandesRepository.createQueryBuilder.mockReturnValue(qb);
      mockQrCodeEstandePresencaRepository.find.mockResolvedValue(mockPresencas);

      const result = await service.encontrarPorEvento('evento-1', 'part-1');

      expect(result[0].estande.id).toBe('est-1');
      expect(result[0].visitado).toBe(true);
      expect(mockEstandesRepository.createQueryBuilder).toHaveBeenCalledWith('estande');
      expect(qb.leftJoinAndSelect).toHaveBeenCalledWith('estande.imagem', 'imagem');
      expect(qb.where).toHaveBeenCalledWith('estande.eventoId = :eventoId', { eventoId: 'evento-1' });
    });

    it('deve retornar visitado false se participante não visitou', async () => {
      const mockEstandes = [{ id: 'est-1', nome: 'Estande A' }];
      const mockPresencas = [];
      
      const qb = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        loadRelationCountAndMap: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(mockEstandes),
      };
      mockEstandesRepository.createQueryBuilder.mockReturnValue(qb);
      mockQrCodeEstandePresencaRepository.find.mockResolvedValue(mockPresencas);

      const result = await service.encontrarPorEvento('evento-1', 'part-1');

      expect(result[0].estande.id).toBe('est-1');
      expect(result[0].visitado).toBe(false);
    });
  });
});
