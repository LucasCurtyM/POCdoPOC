import { Test, TestingModule } from '@nestjs/testing';
import { AvisosService } from './avisos.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventoAvisos } from '../../core/entities/evento/evento-avisos.entity';

describe('AvisosService', () => {
  let service: AvisosService;
  let mockEventoAvisosRepository: any;

  beforeEach(async () => {
    mockEventoAvisosRepository = {
      find: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AvisosService,
        {
          provide: getRepositoryToken(EventoAvisos),
          useValue: mockEventoAvisosRepository,
        },
      ],
    }).compile();

    service = module.get<AvisosService>(AvisosService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return list of avisos', async () => {
    const result = await service.encontrarAvisosEvento('evento1');
    expect(result).toEqual([]);
    expect(mockEventoAvisosRepository.find).toHaveBeenCalled();
  });
});
