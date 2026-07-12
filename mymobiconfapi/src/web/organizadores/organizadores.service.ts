import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ClienteOrganizadoresRoles } from 'src/core/entities/cliente/cliente-organizadores-roles.entity';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { Cliente } from 'src/core/entities/cliente/cliente.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { DataSource, Repository, Not } from 'typeorm';
import { CriarClienteDto } from './dto/criar-cliente.dto';
import { ClienteDados } from 'src/core/entities/cliente/cliente-dados.entity';
import { CriarOrganizadorDTO } from './dto/criar-organizador.dto';
import { AtualizarOrganizadorDto } from './dto/atualizar-organizador.dto';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

import { GetOrganizadoresQueryParamsDTO } from './dto/organizadores-query-dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { OrderEnum } from 'src/core/utils/paginacao.dto';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';

@Injectable()
export class OrganizadoresService {
  constructor(
    @InjectRepository(Cliente)
    private readonly clienteRepository: Repository<Cliente>,
    @InjectRepository(ClienteOrganizadores)
    private readonly clienteOrganizadoresRepository: Repository<ClienteOrganizadores>,
    @InjectRepository(ClienteOrganizadoresRoles)
    private readonly clienteOrganizadoresRolesRepository: Repository<ClienteOrganizadoresRoles>,
    private readonly dataSource: DataSource,
    private cryptoService: CryptoService,
    private readonly appI18n: AppI18nService
  ) {}

  async create(criarClienteDto: CriarClienteDto): Promise<string> {
    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();
    try {
      const cliente = new Cliente();
      cliente.createdBy = cliente.updatedBy = process.env.SYSTEM_UUIID;

      const clienteCriado = await contextRunner.manager.save(Cliente, cliente);

      await contextRunner.manager.save(ClienteDados, {
        clienteId: clienteCriado.id,
        createdBy: process.env.SYSTEM_UUIID,
        updatedBy: process.env.SYSTEM_UUIID,
        ...criarClienteDto.clienteDados,
      });

      await contextRunner.manager.save(ClienteOrganizadores, {
        clienteId: clienteCriado.id,
        createdBy: process.env.SYSTEM_UUIID,
        updatedBy: process.env.SYSTEM_UUIID,
        ...criarClienteDto.organizador,
      });

      await contextRunner.commitTransaction();

      return this.appI18n.t('web.ORGANIZADORES.CRIADO_SUCESSO');
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }
  }

  async createOrganizador(
    organizador: ClienteOrganizadores,
    criarClienteOrganizadorDto: CriarOrganizadorDTO
  ) {
    const novoOrganizador = {
      ...criarClienteOrganizadorDto,
      clienteId: organizador.clienteId,
      createdBy: organizador.id,
      updatedBy: organizador.id,
    };

    await this.clienteOrganizadoresRepository.save(novoOrganizador);

    return this.appI18n.t('web.ORGANIZADORES.CADASTRADO_SUCESSO');
  }

  async atualizarOrganizador(
    atualizarOrganizadorDto: AtualizarOrganizadorDto,
    organizador: ClienteOrganizadores,
    updatedBy: string
  ) {
    const attOrganizador = {
      ...organizador,
      ...atualizarOrganizadorDto,
      updatedBy,
    };

    await this.clienteOrganizadoresRepository.save(attOrganizador);

    return this.appI18n.t('web.ORGANIZADORES.ATUALIZADO_SUCESSO');
  }

  async ativarOrganizador(
    id: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    if (id === organizador.id) {
      throw new BadRequestException(
        this.appI18n.t('web.ORGANIZADORES.ACESSO_NEGADO_AUTO_MODIFICACAO')
      );
    }

    const organizadorCadastrado = await this.clienteOrganizadoresRepository
      .createQueryBuilder('cliente_organizadores')
      .where('cliente_organizadores.id = :id', { id })
      .getOne();

    if (organizador.clienteId != organizadorCadastrado.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.ORGANIZADORES.ACESSO_NEGADO_CLIENTE')
      );
    }

    await this.clienteOrganizadoresRepository.save({
      ...organizadorCadastrado,
      ativo: !organizadorCadastrado.ativo,
      updatedBy: organizador.id,
    });

    return this.appI18n.t('web.ORGANIZADORES.OPERACAO_SUCESSO');
  }

  async findByEmail(email: string) {
    return this.clienteRepository
      .createQueryBuilder('cliente')
      .leftJoinAndSelect('cliente.dados', 'cliente_dados')
      .where('cliente_dados.email = :email', { email: email })
      .andWhere('cliente.deletedAt IS NULL')
      .getOne();
  }

  async findByTelefone(telefone: string) {
    return this.clienteRepository
      .createQueryBuilder('cliente')
      .leftJoinAndSelect('cliente.dados', 'cliente_dados')
      .where('cliente_dados.telefone = :telefone', { telefone: telefone })
      .andWhere('cliente.deletedAt IS NULL')
      .getOne();
  }

  async findOrganizadorByEmail(
    email: string
  ): Promise<ClienteOrganizadores> {
    return this.clienteOrganizadoresRepository
      .createQueryBuilder('cliente_organizadores')
      .where('cliente_organizadores.email = :email', { email })
      .andWhere('cliente_organizadores.deletedAt IS NULL')
      .andWhere('cliente_organizadores.ativo IS TRUE')
      .getOne();
  }

  async findOrganizadorByCliente(
    emailOrganizador: string,
    emailCliente: string
  ): Promise<ClienteOrganizadores> {
    return await this.clienteOrganizadoresRepository
      .createQueryBuilder('cliente_organizadores')
      .innerJoinAndSelect('cliente_organizadores.cliente', 'cliente')
      .innerJoinAndSelect('cliente_organizadores.role', 'role')
      .innerJoinAndSelect('cliente.dados', 'cliente_dados')
      .where('cliente_organizadores.email = :emailOrganizador', {
        emailOrganizador: emailOrganizador,
      })
      .andWhere('cliente_dados.email = :emailCliente', {
        emailCliente: emailCliente,
      })
      .andWhere('cliente.deletedAt IS NULL')
      .andWhere('cliente_organizadores.deletedAt IS NULL')
      .andWhere('cliente_organizadores.ativo IS TRUE')
      .getOne();
  }

  async findOrganizadorById(id: string): Promise<ClienteOrganizadores> {
    return this.clienteOrganizadoresRepository
      .createQueryBuilder('cliente_organizadores')
      .innerJoinAndSelect(
        'cliente_organizadores.role',
        'cliente_organizadores_roles'
      )
      .where('cliente_organizadores.id = :id', { id })
      .andWhere('cliente_organizadores.deletedAt IS NULL')
      .andWhere('cliente_organizadores.ativo IS TRUE')
      .getOne();
  }

  async getOrganizadores(
    clienteId: string,
    organizadorId: string,
    query: GetOrganizadoresQueryParamsDTO
  ): Promise<IPaginatedResult<ClienteOrganizadores>> {
    const { page = 1, limit = 10, order = OrderEnum.DESC, search } = query;

    const skip = (page - 1) * limit;

    const queryBuilder = this.clienteOrganizadoresRepository
      .createQueryBuilder('cliente_organizadores')
      .where('cliente_organizadores.clienteId = :clienteId', { clienteId })
      .andWhere('cliente_organizadores.id != :organizadorId', { organizadorId })
      .andWhere('cliente_organizadores.deletedAt IS NULL')
      .leftJoinAndSelect(
        'cliente_organizadores.role',
        'cliente_organizadores_roles'
      )
      .orderBy('cliente_organizadores.createdAt', order)
      .skip(skip)
      .take(limit);

    if (search) {
      queryBuilder.andWhere('cliente_organizadores.nome ILIKE :search', {
        search: `%${search}%`,
      });
    }

    const [organizadores, total] = await queryBuilder.getManyAndCount();

    const organizadoresSemSenha = organizadores.map((organizador) => {
      delete organizador.senha;
      return organizador;
    });

    return {
      data: organizadoresSemSenha,
      totalItems: total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      itemsPerPage: limit,
    };
  }

  async cadastroOrganizador(
    organizador: ClienteOrganizadores,
    body: CriarOrganizadorDTO
  ) {
    const cliente = await this.clienteRepository.findOne({
      where: { id: organizador.clienteId, deletedAt: null },
      relations: ['dados'],
    });

    const emailOrganizadorCriptografado =
      this.cryptoService.criptografaMaoDupla(body.email.toLowerCase());

    const role = await this.clienteOrganizadoresRolesRepository.findOneBy({
      id: body.roleId,
    });

    //Não pode existir mais de um admin por cliente
    if (role && role.nome === OrganizadorRolesEnum.Admin) {
      throw new BadRequestException(
        this.appI18n.t('web.ORGANIZADORES.LIMITE_ADMIN_ATINGIDO')
      );
    }

    const findOrganizador = await this.findOrganizadorByCliente(
      emailOrganizadorCriptografado,
      cliente.dados.email
    );

    if (findOrganizador) {
      throw new BadRequestException(
        this.appI18n.t('web.ORGANIZADORES.JA_CADASTRADO')
      );
    }

    const novoOrganizador = {
      ativo: body.ativo,
      nome: this.cryptoService.criptografaMaoDupla(body.nome),
      email: emailOrganizadorCriptografado,
      senha: this.cryptoService.criptografaMaoUnica(body.senha),
      roleId: body.roleId,
    };

    await this.createOrganizador(organizador, novoOrganizador);

    return {
      message: this.appI18n.t('web.ORGANIZADORES.CADASTRADO_SUCESSO'),
    };
  }

  async lidaAtualizarOrganizador(
    id: string,
    organizador: ClienteOrganizadores,
    body: AtualizarOrganizadorDto
  ) {
    if (id === organizador.id) {
      throw new BadRequestException(
        this.appI18n.t('web.ORGANIZADORES.ACESSO_NEGADO_AUTO_MODIFICACAO')
      );
    }

    const organizadorCadastrado = await this.findOrganizadorById(id);

    if (!organizadorCadastrado) {
      throw new BadRequestException(
        this.appI18n.t('web.ORGANIZADORES.NAO_CADASTRADO')
      );
    }

    if (organizadorCadastrado.clienteId != organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.ORGANIZADORES.ACESSO_NEGADO_CLIENTE')
      );
    }

    const attOrganizador = {
      ativo: body.ativo,
      nome: this.cryptoService.criptografaMaoDupla(body.nome),
      email: this.cryptoService.criptografaMaoDupla(body.email.toLowerCase()),
      senha: this.cryptoService.criptografaMaoUnica(body.senha),
    };

    await this.atualizarOrganizador(
      attOrganizador,
      organizadorCadastrado,
      organizador.id
    );

    return {
      message: this.appI18n.t('web.ORGANIZADORES.EDITADO_SUCESSO'),
    };
  }

  async getOrganizadorRoles() {
    return this.clienteOrganizadoresRolesRepository.find({
      where: {
        nome: Not(OrganizadorRolesEnum.Admin),
      },
    });
  }

  async getAllOrganizadorRoles() {
    return this.clienteOrganizadoresRolesRepository.find();
  }

  async deleteOrganizador(id: string, organizador: ClienteOrganizadores) {
    if (id === organizador.id) {
      throw new BadRequestException(
        this.appI18n.t('web.ORGANIZADORES.ACESSO_NEGADO_AUTO_MODIFICACAO')
      );
    }

    const organizadorParaDeletar = await this.clienteOrganizadoresRepository
      .createQueryBuilder('cliente_organizadores')
      .innerJoinAndSelect(
        'cliente_organizadores.role',
        'cliente_organizadores_roles'
      )
      .where('cliente_organizadores.id = :id', { id })
      .andWhere('cliente_organizadores.deletedAt IS NULL')
      .getOne();

    if (!organizadorParaDeletar) {
      throw new BadRequestException(
        this.appI18n.t('web.ORGANIZADORES.NAO_CADASTRADO')
      );
    }

    if (organizadorParaDeletar.clienteId !== organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.ORGANIZADORES.ACESSO_NEGADO_CLIENTE')
      );
    }

    await this.clienteOrganizadoresRepository.softDelete(id);

    return {
      message: this.appI18n.t('web.ORGANIZADORES.REMOVIDO_SUCESSO'),
    };
  }
}
