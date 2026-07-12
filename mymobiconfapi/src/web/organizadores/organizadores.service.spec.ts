import { Test, TestingModule } from '@nestjs/testing';
import { OrganizadoresService } from './organizadores.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Cliente } from '../../core/entities/cliente/cliente.entity';
import { ClienteOrganizadores } from '../../core/entities/cliente/cliente-organizadores.entity';
import { ClienteOrganizadoresRoles } from '../../core/entities/cliente/cliente-organizadores-roles.entity';
import { DataSource } from 'typeorm';
import { CryptoService } from '../../core/modules/crypto/crypto.service';
import { BadRequestException } from '@nestjs/common';
import { CriarClienteDto } from './dto/criar-cliente.dto';
import { CriarOrganizadorDTO } from './dto/criar-organizador.dto';
import { AtualizarOrganizadorDto } from './dto/atualizar-organizador.dto';
import { I18nContext, I18nService } from 'nestjs-i18n';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { GetOrganizadoresQueryParamsDTO } from './dto/organizadores-query-dto';
import { OrderEnum } from '../../core/utils/paginacao.dto';
import { OrganizadorRolesEnum } from '../../core/enum/cliente-organizador-roles.enum';
import { Not } from 'typeorm';

describe('OrganizadoresService', () => {
  let service: OrganizadoresService;
  let mockClienteRepository: any;
  let mockClienteOrganizadoresRepository: any;
  let mockClienteOrganizadoresRolesRepository: any;
  let mockDataSource: any;
  let mockCryptoService: any;
  let mockQueryRunner: any;

  const mockI18nService = {
    t: jest.fn().mockImplementation((key) => key),
  };

  const mockAppI18nService = {
    t: jest.fn().mockImplementation((key) => key),
  };

  beforeEach(async () => {
    mockQueryRunner = {
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {
        save: jest
          .fn()
          .mockImplementation((entity, data) =>
            Promise.resolve({ id: 'newId', ...data })
          ),
      },
    };

    mockDataSource = {
      createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
    };

    mockClienteRepository = {
      createQueryBuilder: jest.fn(),
      findOne: jest.fn(),
    };

    mockClienteOrganizadoresRepository = {
      createQueryBuilder: jest.fn(),
      save: jest.fn(),
      softDelete: jest.fn(),
    };

    mockClienteOrganizadoresRolesRepository = {
      find: jest.fn(),
    };

    mockCryptoService = {
      criptografaMaoDupla: jest.fn().mockReturnValue('encrypted'),
      criptografaMaoUnica: jest.fn().mockReturnValue('hash'),
      descriptografaMaoDupla: jest.fn().mockReturnValue('decrypted'),
    };

    jest.spyOn(I18nContext, 'current').mockReturnValue({
      lang: 'pt',
    } as any);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrganizadoresService,
        {
          provide: getRepositoryToken(Cliente),
          useValue: mockClienteRepository,
        },
        {
          provide: getRepositoryToken(ClienteOrganizadores),
          useValue: mockClienteOrganizadoresRepository,
        },
        {
          provide: getRepositoryToken(ClienteOrganizadoresRoles),
          useValue: mockClienteOrganizadoresRolesRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: CryptoService,
          useValue: mockCryptoService,
        },
        {
          provide: I18nService,
          useValue: mockI18nService,
        },
        {
          provide: AppI18nService,
          useValue: mockAppI18nService,
        },
      ],
    }).compile();

    service = module.get<OrganizadoresService>(OrganizadoresService);
  });

  describe('create', () => {
    it('deve criar cliente e organizador com sucesso', async () => {
      const dto = new CriarClienteDto();
      dto.clienteDados = { nome: 'Cliente' } as any;
      dto.organizador = { nome: 'Org' } as any;

      const result = await service.create(dto);
      expect(result).toBe('web.ORGANIZADORES.CRIADO_SUCESSO');
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });

    it('deve fazer rollback da transação em caso de erro', async () => {
      const dto = new CriarClienteDto();
      dto.clienteDados = { nome: 'Cliente' } as any;

      mockQueryRunner.manager.save.mockRejectedValue(
        new Error('Erro ao salvar')
      );

      await expect(service.create(dto)).rejects.toThrow('Erro ao salvar');
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });
  });

  describe('createOrganizador', () => {
    it('deve criar organizador', async () => {
      const organizador = { clienteId: 'cliente1', id: 'orgCreator' } as any;
      const dto = new CriarOrganizadorDTO();

      const result = await service.createOrganizador(organizador, dto);

      expect(result).toBe('web.ORGANIZADORES.CADASTRADO_SUCESSO');
      expect(mockClienteOrganizadoresRepository.save).toHaveBeenCalled();
    });
  });

  describe('atualizarOrganizador', () => {
    it('deve atualizar organizador', async () => {
      const organizador = { id: 'org1' } as any;
      const dto = new AtualizarOrganizadorDto();

      const result = await service.atualizarOrganizador(
        dto,
        organizador,
        'updaterId'
      );

      expect(result).toBe('web.ORGANIZADORES.ATUALIZADO_SUCESSO');
      expect(mockClienteOrganizadoresRepository.save).toHaveBeenCalled();
    });
  });

  describe('ativarOrganizador', () => {
    it('deve lançar exceção se organizador não encontrado ou de outro cliente', async () => {
      const queryBuilderMock = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ id: 'org1', clienteId: 'outro' }),
      };
      mockClienteOrganizadoresRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const organizador = { clienteId: 'cliente1' } as any;

      await expect(
        service.ativarOrganizador('org1', organizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção ao tentar ativar a própria conta', async () => {
      const organizador = { id: 'org1', clienteId: 'cliente1' } as any;
      await expect(
        service.ativarOrganizador('org1', organizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve ativar organizador com sucesso', async () => {
      const queryBuilderMock = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          id: 'org1',
          clienteId: 'cliente1',
          ativo: false,
        }),
      };
      mockClienteOrganizadoresRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );
      mockClienteOrganizadoresRepository.save.mockResolvedValue({});

      const organizador = { clienteId: 'cliente1' } as any;

      const result = await service.ativarOrganizador('org1', organizador);
      expect(result).toBe('web.ORGANIZADORES.OPERACAO_SUCESSO');
    });
  });

  describe('findByEmail', () => {
    it('deve retornar cliente pelo email', async () => {
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ id: 'cliente1' }),
      };
      mockClienteRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const result = await service.findByEmail('teste@email.com');

      expect(result).toEqual({ id: 'cliente1' });
      expect(mockClienteRepository.createQueryBuilder).toHaveBeenCalledWith(
        'cliente'
      );
      expect(queryBuilderMock.where).toHaveBeenCalledWith(
        'cliente_dados.email = :email',
        { email: 'teste@email.com' }
      );
    });
  });

  describe('findByTelefone', () => {
    it('deve retornar cliente pelo telefone', async () => {
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ id: 'cliente1' }),
      };
      mockClienteRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const result = await service.findByTelefone('123456789');

      expect(result).toEqual({ id: 'cliente1' });
      expect(mockClienteRepository.createQueryBuilder).toHaveBeenCalledWith(
        'cliente'
      );
      expect(queryBuilderMock.where).toHaveBeenCalledWith(
        'cliente_dados.telefone = :telefone',
        { telefone: '123456789' }
      );
    });
  });

  describe('findOrganizadorByEmail', () => {
    it('deve retornar organizador pelo email apenas se estiver ativo', async () => {
      const queryBuilderMock = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ id: 'org1' }),
      };
      mockClienteOrganizadoresRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const result = await service.findOrganizadorByEmail('teste@email.com');

      expect(result).toEqual({ id: 'org1' });
      expect(
        mockClienteOrganizadoresRepository.createQueryBuilder
      ).toHaveBeenCalledWith('cliente_organizadores');
      expect(queryBuilderMock.where).toHaveBeenCalledWith(
        'cliente_organizadores.email = :email',
        { email: 'teste@email.com' }
      );
      expect(queryBuilderMock.andWhere).toHaveBeenCalledWith(
        'cliente_organizadores.ativo IS TRUE'
      );
    });
  });

  describe('findOrganizadorByCliente', () => {
    it('deve retornar organizador por email e cliente apenas se estiver ativo', async () => {
      const queryBuilderMock = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ id: 'org1' }),
      };
      mockClienteOrganizadoresRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const result = await service.findOrganizadorByCliente(
        'org@email.com',
        'client@email.com'
      );

      expect(result).toEqual({ id: 'org1' });
      expect(
        mockClienteOrganizadoresRepository.createQueryBuilder
      ).toHaveBeenCalledWith('cliente_organizadores');
      expect(queryBuilderMock.where).toHaveBeenCalledWith(
        'cliente_organizadores.email = :emailOrganizador',
        { emailOrganizador: 'org@email.com' }
      );
      expect(queryBuilderMock.andWhere).toHaveBeenCalledWith(
        'cliente_organizadores.ativo IS TRUE'
      );
    });
  });

  describe('findOrganizadorById', () => {
    it('deve retornar organizador por id apenas se estiver ativo', async () => {
      const queryBuilderMock = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ id: 'org1' }),
      };
      mockClienteOrganizadoresRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const result = await service.findOrganizadorById('org1');

      expect(result).toEqual({ id: 'org1' });
      expect(queryBuilderMock.where).toHaveBeenCalledWith(
        'cliente_organizadores.id = :id',
        { id: 'org1' }
      );
      expect(queryBuilderMock.andWhere).toHaveBeenCalledWith(
        'cliente_organizadores.ativo IS TRUE'
      );
    });
  });

  describe('lidaAtualizarOrganizador', () => {
    it('deve lançar exceção ao tentar atualizar a própria conta', async () => {
      const organizador = { id: 'org1', clienteId: 'cliente1' } as any;
      const dto = new AtualizarOrganizadorDto();
      dto.email = 'teste@teste.com';
      await expect(
        service.lidaAtualizarOrganizador('org1', organizador, dto)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve atualizar organizador com sucesso', async () => {
      const queryBuilderMock = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest
          .fn()
          .mockResolvedValue({ id: 'org1', clienteId: 'cliente1' }),
      };
      mockClienteOrganizadoresRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );
      mockClienteOrganizadoresRepository.save.mockResolvedValue({});

      const organizador = { id: 'org2', clienteId: 'cliente1' } as any;
      const dto = new AtualizarOrganizadorDto();
      dto.nome = 'New Name';
      dto.email = 'teste@teste.com';

      const result = await service.lidaAtualizarOrganizador(
        'org1',
        organizador,
        dto
      );
      expect(result.message).toBe('web.ORGANIZADORES.EDITADO_SUCESSO');
    });

    it('deve lançar exceção se organizador não encontrado', async () => {
      const queryBuilderMock = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };
      mockClienteOrganizadoresRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const organizador = { id: 'org2', clienteId: 'cliente1' } as any;
      const dto = new AtualizarOrganizadorDto();
      dto.email = 'teste@teste.com';

      await expect(
        service.lidaAtualizarOrganizador('org1', organizador, dto)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se organizador pertence a outro cliente', async () => {
      const queryBuilderMock = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ id: 'org1', clienteId: 'outro' }),
      };
      mockClienteOrganizadoresRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const organizador = { id: 'org2', clienteId: 'cliente1' } as any;
      const dto = new AtualizarOrganizadorDto();
      dto.email = 'teste@teste.com';

      await expect(
        service.lidaAtualizarOrganizador('org1', organizador, dto)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getOrganizadores', () => {
    it('deve retornar lista paginada de organizadores sem a senha e excluindo o solicitante', async () => {
      const mockResult = [{ id: 'org2', senha: '123' }];
      const queryBuilderMock = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([mockResult, 1]),
      };
      mockClienteOrganizadoresRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const queryDto = new GetOrganizadoresQueryParamsDTO();
      const result = await service.getOrganizadores(
        'cliente1',
        'org1',
        queryDto
      );

      expect(result.data).toHaveLength(1);
      expect(result.totalItems).toBe(1);
      expect(result.data[0]).not.toHaveProperty('senha');
      expect(queryBuilderMock.andWhere).toHaveBeenCalledWith(
        'cliente_organizadores.id != :organizadorId',
        { organizadorId: 'org1' }
      );
    });
  });

  describe('getOrganizadorRoles', () => {
    it('deve retornar roles dos organizadores excluindo admin', async () => {
      const roles = [{ id: 1, nome: 'ORGANIZADOR' }];
      mockClienteOrganizadoresRolesRepository.find.mockResolvedValue(roles);

      const result = await service.getOrganizadorRoles();

      expect(result).toEqual(roles);
      expect(mockClienteOrganizadoresRolesRepository.find).toHaveBeenCalledWith(
        {
          where: {
            nome: Not(OrganizadorRolesEnum.Admin),
          },
        }
      );
    });
  });

  describe('deleteOrganizador', () => {
    it('deve lançar exceção ao tentar deletar a própria conta', async () => {
      const organizador = { id: 'org1', clienteId: 'cliente1' } as any;
      await expect(
        service.deleteOrganizador('org1', organizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve deletar organizador com sucesso (soft delete)', async () => {
      const mockOrganizadorAlvo = {
        id: 'alvo',
        clienteId: 'cliente1',
      };
      // Mock para findOrganizadorById
      const queryBuilderMock = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(mockOrganizadorAlvo),
      };
      // O mock do repository já foi configurado no beforeEach, mas precisamos garantir que createQueryBuilder retorne isso
      mockClienteOrganizadoresRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );
      mockClienteOrganizadoresRepository.softDelete.mockResolvedValue({});

      const mockAdmin = { clienteId: 'cliente1', id: 'adminId' } as any;

      const result = await service.deleteOrganizador('alvo', mockAdmin);

      expect(result.message).toBe('web.ORGANIZADORES.REMOVIDO_SUCESSO');
      expect(
        mockClienteOrganizadoresRepository.softDelete
      ).toHaveBeenCalledWith('alvo');
    });

    it('deve lançar erro se organizador não encontrado', async () => {
      const queryBuilderMock = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };
      mockClienteOrganizadoresRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const mockAdmin = { clienteId: 'cliente1' } as any;

      await expect(
        service.deleteOrganizador('alvo', mockAdmin)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar erro se tentar deletar organizador de outro cliente', async () => {
      const mockOrganizadorAlvo = {
        id: 'alvo',
        clienteId: 'outroCliente',
      };
      const queryBuilderMock = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(mockOrganizadorAlvo),
      };
      mockClienteOrganizadoresRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const mockAdmin = { clienteId: 'cliente1' } as any;

      await expect(
        service.deleteOrganizador('alvo', mockAdmin)
      ).rejects.toThrow(BadRequestException);
    });
  });
});
