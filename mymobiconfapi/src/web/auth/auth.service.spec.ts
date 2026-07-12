import { Test, TestingModule } from '@nestjs/testing';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { CryptoService } from '../../core/modules/crypto/crypto.service';
import { OrganizadoresService } from '../organizadores/organizadores.service';
import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { LoginClienteDTO } from './dto/login-cliente.dto';
import { CadastroClienteDTO } from './dto/cadastro-cliente.dto';
import { OrganizadorRolesEnum } from '../../core/enum/cliente-organizador-roles.enum';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, QueryRunner } from 'typeorm';
import { TokenRecuperacaoSenhaOrganizador } from 'src/core/entities/recuperacao/token-recuperacao-senha-organizador.entity';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { EmailService } from 'src/core/modules/nodemailer/mailer.service';
import { WebRequestPasswordDTO } from './dto/request-password.dto';
import { WebUpdatePasswordDTO } from './dto/update-password.dto';

describe('AuthService', () => {
  let service: AuthService;
  let mockOrganizadoresService: any;
  let mockJwtService: any;
  let mockCryptoService: any;
  let mockAppI18nService: any;
  let mockResetTokenRepository: any;
  let mockOrganizadorRepository: any;
  let mockEmailService: any;
  let mockQueryRunner: any;
  let mockDataSource: any;

  beforeEach(async () => {
    mockQueryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {
        save: jest.fn(),
        findBy: jest.fn(),
        findOne: jest.fn(),
      },
    };

    mockDataSource = {
      createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
    };
    mockOrganizadoresService = {
      findOrganizadorByCliente: jest.fn(),
      findOrganizadorByEmail: jest.fn(),
      findByEmail: jest.fn(),
      findByTelefone: jest.fn(),
      getOrganizadorRoles: jest.fn(),
      getAllOrganizadorRoles: jest.fn(),
      create: jest.fn(),
    };

    mockJwtService = {
      sign: jest.fn(),
      decode: jest.fn(),
      verify: jest.fn(),
    };

    mockCryptoService = {
      criptografaMaoDupla: jest.fn(),
      criptografaMaoUnica: jest.fn(),
      descriptografaMaoDupla: jest.fn(),
    };

    mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };

    mockResetTokenRepository = {
      findOne: jest.fn(),
      findBy: jest.fn(),
      findOneBy: jest.fn(),
      save: jest.fn(),
    };

    mockOrganizadorRepository = {
      findOneBy: jest.fn(),
      save: jest.fn(),
    };

    mockEmailService = {
      enviarEmail: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: OrganizadoresService,
          useValue: mockOrganizadoresService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: CryptoService,
          useValue: mockCryptoService,
        },
        {
          provide: AppI18nService,
          useValue: mockAppI18nService,
        },
        {
          provide: getRepositoryToken(TokenRecuperacaoSenhaOrganizador),
          useValue: mockResetTokenRepository,
        },
        {
          provide: getRepositoryToken(ClienteOrganizadores),
          useValue: mockOrganizadorRepository,
        },
        {
          provide: EmailService,
          useValue: mockEmailService,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('loginCliente', () => {
    it('deve lançar exceção se organizador não encontrado ou senha inválida', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue('encrypted');
      mockCryptoService.criptografaMaoUnica.mockReturnValue('encryptedPass');
      mockOrganizadoresService.findOrganizadorByCliente.mockResolvedValue(null);

      const dto = new LoginClienteDTO();
      dto.emailOrganizador = 'org@test.com';
      dto.emailCliente = 'cli@test.com';
      dto.senha = 'pass';

      await expect(service.loginCliente(dto)).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('deve retornar tokens se login válido', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue('encrypted');
      mockCryptoService.criptografaMaoUnica.mockReturnValue('encryptedPass');
      mockOrganizadoresService.findOrganizadorByCliente.mockResolvedValue({
        id: 'orgId',
        senha: 'encryptedPass',
        role: { nome: 'admin' },
      });
      mockJwtService.sign.mockReturnValue('token');

      const dto = new LoginClienteDTO();
      dto.emailOrganizador = 'org@test.com';
      dto.emailCliente = 'cli@test.com';
      dto.senha = 'pass';

      const result = await service.loginCliente(dto);
      expect(result).toHaveProperty('access_token', 'token');
      expect(result).toHaveProperty('refresh_token', 'token');
    });
  });

  describe('refreshToken', () => {
    it('deve lançar exceção se token inválido', async () => {
      mockJwtService.decode.mockReturnValue(null);
      expect(() => service.refreshToken('token')).toThrow(
        UnauthorizedException
      );
    });

    it('deve retornar novos tokens se refresh token válido', async () => {
      mockJwtService.decode.mockReturnValue({ sub: 'sub', role: 'admin' });
      mockJwtService.verify.mockReturnValue({});
      mockJwtService.sign.mockReturnValue('newToken');

      const result = service.refreshToken('token');
      expect(result).toHaveProperty('access_token', 'newToken');
      expect(result).toHaveProperty('refresh_token', 'newToken');
    });
  });

  describe('validateRefreshToken', () => {
    it('deve retornar payload se válido', () => {
      mockJwtService.verify.mockReturnValue({ sub: 'test' });
      expect(service.validateRefreshToken('token')).toEqual({ sub: 'test' });
    });

    it('deve lançar exceção se inválido', () => {
      mockJwtService.verify.mockImplementation(() => {
        throw new Error();
      });
      expect(() => service.validateRefreshToken('token')).toThrow(
        UnauthorizedException
      );
    });
  });

  describe('cadastroCliente', () => {
    it('deve lançar exceção se cliente já cadastrado', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue('encrypted');
      mockOrganizadoresService.findByEmail.mockResolvedValue({});
      mockOrganizadoresService.getAllOrganizadorRoles.mockResolvedValue([]);

      const dto = new CadastroClienteDTO();
      dto.email = 'test@test.com';
      dto.telefone = '123';
      dto.emailOrganizador = 'org@test.com';

      await expect(service.cadastroCliente(dto)).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('deve lançar exceção se o telefone já estiver cadastrado', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue('encrypted');
      mockOrganizadoresService.findByEmail.mockResolvedValue(null);
      mockOrganizadoresService.findByTelefone.mockResolvedValue({});
      mockOrganizadoresService.getAllOrganizadorRoles.mockResolvedValue([]);

      const dto = new CadastroClienteDTO();
      dto.email = 'test@test.com';
      dto.telefone = '123';
      dto.emailOrganizador = 'org@test.com';

      await expect(service.cadastroCliente(dto)).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('deve registrar com sucesso', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue('encrypted');
      mockCryptoService.criptografaMaoUnica.mockReturnValue('encryptedPass');

      mockOrganizadoresService.findByEmail.mockResolvedValue(null);
      mockOrganizadoresService.findByTelefone.mockResolvedValue(null);
      mockOrganizadoresService.findOrganizadorByCliente.mockResolvedValue(null);
      mockOrganizadoresService.getAllOrganizadorRoles.mockResolvedValue([
        { id: 'roleId', nome: OrganizadorRolesEnum.Admin },
      ]);
      mockOrganizadoresService.create.mockResolvedValue({});

      const dto = new CadastroClienteDTO();
      dto.email = 'test@test.com';
      dto.telefone = '123';
      dto.emailOrganizador = 'org@test.com';
      dto.nome = 'nome';
      dto.nomeOrganizador = 'nomeOrg';
      dto.senhaOrganizador = 'pass';

      const result = await service.cadastroCliente(dto);
      expect(result).toBe('web.AUTH.CLIENTE_CADASTRADO_SUCESSO');
    });

    it('deve lançar exceção se não existir o papel Admin', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue('encrypted');
      mockCryptoService.criptografaMaoUnica.mockReturnValue('encryptedPass');

      mockOrganizadoresService.findByEmail.mockResolvedValue(null);
      mockOrganizadoresService.findByTelefone.mockResolvedValue(null);
      mockOrganizadoresService.findOrganizadorByCliente.mockResolvedValue(null);
      mockOrganizadoresService.getAllOrganizadorRoles.mockResolvedValue([]);

      const dto = new CadastroClienteDTO();
      dto.email = 'test@test.com';
      dto.telefone = '123';
      dto.emailOrganizador = 'org@test.com';
      dto.nome = 'nome';
      dto.nomeOrganizador = 'nomeOrg';
      dto.senhaOrganizador = 'pass';

      await expect(service.cadastroCliente(dto)).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('requestNewPassword', () => {
    it('deve lançar exceção se organizador não cadastrado', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue('encrypted');
      mockOrganizadoresService.findOrganizadorByCliente.mockResolvedValue(null);

      const dto = new WebRequestPasswordDTO();
      dto.emailOrganizador = 'org@test.com';
      dto.emailCliente = 'empresa@test.com';

      await expect(service.requestNewPassword(dto)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve lançar exceção se organizador estiver inativo', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue('encrypted');
      mockOrganizadoresService.findOrganizadorByCliente.mockResolvedValue({
        id: 'orgId',
        ativo: false,
      });

      const dto = new WebRequestPasswordDTO();
      dto.emailOrganizador = 'org@test.com';
      dto.emailCliente = 'empresa@test.com';

      await expect(service.requestNewPassword(dto)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve invalidar tokens anteriores, criar novo e enviar e-mail para organizador e cliente', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue('encrypted');
      mockCryptoService.descriptografaMaoDupla
        .mockReturnValueOnce('Org Nome')           // nome do organizador
        .mockReturnValueOnce('empresa@real.com');  // email do cliente

      mockOrganizadoresService.findOrganizadorByCliente.mockResolvedValue({
        id: 'orgId',
        ativo: true,
        nome: 'encrypted_nome',
        cliente: {
          dados: { email: 'encrypted_email_cliente' },
        },
      });
      mockQueryRunner.manager.findBy.mockResolvedValue([
        { id: 'token1', ativo: true },
      ]);
      mockQueryRunner.manager.findOne.mockResolvedValue(null);
      mockQueryRunner.manager.save.mockResolvedValue({ token: '12345', ativo: true });
      mockEmailService.enviarEmail.mockResolvedValue(undefined);

      const dto = new WebRequestPasswordDTO();
      dto.emailOrganizador = 'org@test.com';
      dto.emailCliente = 'empresa@test.com';

      const result = await service.requestNewPassword(dto);

      expect(mockOrganizadoresService.findOrganizadorByCliente).toHaveBeenCalledWith(
        'encrypted',
        'encrypted'
      );
      // Dois emails enviados em paralelo
      expect(mockEmailService.enviarEmail).toHaveBeenCalledTimes(2);
      expect(mockEmailService.enviarEmail).toHaveBeenCalledWith(
        'org@test.com',
        expect.any(String),
        expect.any(String),
        expect.any(Array),
        expect.any(String),
        expect.any(String)
      );
      expect(mockEmailService.enviarEmail).toHaveBeenCalledWith(
        'empresa@real.com',
        expect.any(String),
        expect.any(String),
        expect.any(Array),
        expect.any(String),
        expect.any(String)
      );
      expect(result).toBe('web.AUTH.TOKEN_ENVIADO_SUCESSO');
    });
  });

  describe('updatePassword', () => {
    it('deve lançar exceção se token não encontrado ou inválido', async () => {
      mockResetTokenRepository.findOneBy.mockResolvedValue(null);

      const dto = new WebUpdatePasswordDTO();
      dto.token = '99999';
      dto.senha = 'novaSenha';

      await expect(service.updatePassword(dto)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve lançar NotFoundException se organizador não encontrado', async () => {
      mockResetTokenRepository.findOneBy.mockResolvedValue({
        id: 'tid',
        token: '12345',
        ativo: true,
        organizadorId: 'orgId',
      });
      mockOrganizadorRepository.findOneBy.mockResolvedValue(null);

      const dto = new WebUpdatePasswordDTO();
      dto.token = '12345';
      dto.senha = 'novaSenha';

      await expect(service.updatePassword(dto)).rejects.toThrow(
        NotFoundException
      );
    });

    it('deve lançar BadRequestException se organizador estiver inativo', async () => {
      mockResetTokenRepository.findOneBy.mockResolvedValue({
        id: 'tid',
        token: '12345',
        ativo: true,
        organizadorId: 'orgId',
      });
      mockOrganizadorRepository.findOneBy.mockResolvedValue({
        id: 'orgId',
        ativo: false,
      });

      const dto = new WebUpdatePasswordDTO();
      dto.token = '12345';
      dto.senha = 'novaSenha';

      await expect(service.updatePassword(dto)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve atualizar a senha e invalidar o token com sucesso', async () => {
      const tokenSalvo = {
        id: 'tid',
        token: '12345',
        ativo: true,
        organizadorId: 'orgId',
      };
      const organizador = { id: 'orgId', senha: 'oldHash', ativo: true };

      mockResetTokenRepository.findOneBy.mockResolvedValue(tokenSalvo);
      mockOrganizadorRepository.findOneBy.mockResolvedValue(organizador);
      mockCryptoService.criptografaMaoUnica.mockReturnValue('newHash');
      mockOrganizadorRepository.save.mockResolvedValue({});
      mockResetTokenRepository.save.mockResolvedValue({});

      const dto = new WebUpdatePasswordDTO();
      dto.token = '12345';
      dto.senha = 'novaSenha';

      const result = await service.updatePassword(dto);

      expect(mockQueryRunner.manager.save).toHaveBeenCalledWith(ClienteOrganizadores, {
        ...organizador,
        senha: 'newHash',
      });
      expect(mockQueryRunner.manager.save).toHaveBeenCalledWith(TokenRecuperacaoSenhaOrganizador, {
        ...tokenSalvo,
        ativo: false,
      });
      expect(result).toBe('web.AUTH.SENHA_MODIFICADA_SUCESSO');
    });
  });
});
