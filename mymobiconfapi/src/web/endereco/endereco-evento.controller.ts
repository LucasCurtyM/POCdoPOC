import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { EnderecoEventoService } from './endereco-evento.service';
import { CriarEnderecoEventoDto } from './dto/criar-endereco-evento.dto';
import { AtualizarEnderecoEventoDto } from './dto/atualizar-endereco-evento.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { EnderecoEvento } from '../../core/entities/endereco/endereco-evento.entity';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { GetUser } from 'src/core/decorators/user.decorator';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { Roles } from 'src/core/decorators/roles.decorator';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { GetEnderecoQueryParamsDto } from './dto/get-endereco-query-params.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';

@ApiTags('WEB - Endereços')
@Controller('enderecos')
export class EnderecoEventoController {
  constructor(private readonly enderecoService: EnderecoEventoService) {}

  @ApiOperation({
    summary: 'Cadastra um endereço de evento no banco de dados',
  })
  @ApiResponse({
    status: 201,
    description: 'Retorna o endereço criado',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Post()
  async create(
    @Body() createEnderecoEventoDto: CriarEnderecoEventoDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.enderecoService.create(createEnderecoEventoDto, organizador);
  }

  @ApiOperation({
    summary: 'Obtém todos os endereços de evento do banco de dados',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna todos os endereços criados pelo cliente',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Get()
  async findAll(
    @Query() query: GetEnderecoQueryParamsDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<IPaginatedResult<EnderecoEvento>> {
    const { clienteId } = organizador;

    return this.enderecoService.findAll(clienteId, query);
  }

  @ApiOperation({
    summary: 'Obtém o registro de endereço de evento baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna o endereço para o respectivo id',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Get(':id')
  async findOneById(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<EnderecoEvento> {
    return this.enderecoService.findOneById(id, organizador);
  }

  @ApiOperation({
    summary: 'Atualiza um registro de endereço de evento baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna o endereço com as informações atualizadas',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Patch(':id')
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateEnderecoEventoDto: AtualizarEnderecoEventoDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.enderecoService.update(
      id,
      updateEnderecoEventoDto,
      organizador
    );
  }

  @ApiOperation({
    summary: 'Remove um registro de endereço de evento baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Delete(':id')
  async remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.enderecoService.remove(id, organizador);
  }
}
