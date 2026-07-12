import { Test, TestingModule } from '@nestjs/testing';
import { PatrocinadoresService } from './patrocinadores.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventoPatrocinadores } from '../../core/entities/evento/evento-patrocinadores.entity';

describe('PatrocinadoresService', () => {
  let service: PatrocinadoresService;
  let mockEventoPatrocinadoresRepository: any;

  beforeEach(async () => {
    mockEventoPatrocinadoresRepository = {
      createQueryBuilder: jest.fn(() => ({
        leftJoin: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([]),
      })),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PatrocinadoresService,
        {
          provide: getRepositoryToken(EventoPatrocinadores),
          useValue: mockEventoPatrocinadoresRepository,
        },
      ],
    }).compile();

    service = module.get<PatrocinadoresService>(PatrocinadoresService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return empty list if no sponsors found via query builder', async () => {
    const result = await service.encontrarPatrocinadoresPorEventoMobile('evento1');
    expect(result).toEqual([]);
    expect(mockEventoPatrocinadoresRepository.createQueryBuilder).toHaveBeenCalled();
  });

  it('deve retornar a lista de patrocinadores corretamente mapeada', async () => {
    const rawResults = [
      {
        evento_patrocinadores_id: 'p1',
        evento_patrocinadores_nome: 'Patrocinador 1',
        evento_patrocinadores_url: 'http://site.com',
        evento_patrocinadores_prioridade: 1,
        evento_patrocinadores_eventoId: 'evento1',
        patrocinadorimagemurl: 'http://img.com/1.png',
      },
      {
        evento_patrocinadores_id: 'p2',
        evento_patrocinadores_nome: 'Patrocinador 2',
        evento_patrocinadores_url: 'http://site2.com',
        evento_patrocinadores_prioridade: 2,
        evento_patrocinadores_eventoId: 'evento1',
        patrocinadorimagemurl: 'http://img.com/2.png',
      },
    ];

    const queryBuilder: any = {
      leftJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue(rawResults),
    };

    mockEventoPatrocinadoresRepository.createQueryBuilder.mockReturnValue(queryBuilder);

    const result = await service.encontrarPatrocinadoresPorEventoMobile('evento1') as any[];

    expect(result).toHaveLength(2);
    expect(result[0].id).toBe('p1');
    expect(result[0].nome).toBe('Patrocinador 1');
    expect(result[0].patrocinadorImagemUrl).toBe('http://img.com/1.png');

    expect(result[1].id).toBe('p2');
    expect(result[1].nome).toBe('Patrocinador 2');
    expect(result[1].patrocinadorImagemUrl).toBe('http://img.com/2.png');

    expect(queryBuilder.where).toHaveBeenCalledWith('evento_patrocinadores.deletedAt IS NULL');
    expect(queryBuilder.andWhere).toHaveBeenCalledWith('evento_patrocinadores.eventoId = :idEvento', { idEvento: 'evento1' });
  });
});
