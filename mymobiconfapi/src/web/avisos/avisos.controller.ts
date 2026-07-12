import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AvisosService } from './avisos.service';
import {
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from 'src/core/decorators/roles.decorator';
import { GetUser } from 'src/core/decorators/user.decorator';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { EventoAvisos } from 'src/core/entities/evento/evento-avisos.entity';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { OrderEnum } from 'src/core/utils/paginacao.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { CriarAvisoDto } from './dto/criar-aviso.dto';
import { GetAvisosQueryParamsDTO } from './dto/get-avisos-query.dto';

@ApiTags('WEB - Avisos')
@Controller('avisos')
export class AvisosController {
  constructor(private readonly avisosService: AvisosService) {}

  @ApiOperation({
    summary: 'Cadastra um aviso no banco de dados',
  })
  @ApiResponse({
    status: 201,
    description: 'Retorna o registro de aviso criado',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Post()
  async criar(
    @Body() criarAvisoDto: CriarAvisoDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.avisosService.criar(criarAvisoDto, organizador);
  }

  @ApiOperation({
    summary: 'Obtém todos os avisos do evento',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna todos os registros de aviso baseado no id do evento',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Número da página (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Quantidade de itens por página (default: 10)',
  })
  @ApiQuery({
    name: 'order',
    required: false,
    enum: OrderEnum,
    description:
      'Ordem dos resultados (ASC para crescente, DESC para decrescente, default: DESC)',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Termo para buscar mensagem comentario',
  })
  @Get()
  async encontrarAvisosEvento(
    @Query() query: GetAvisosQueryParamsDTO,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<IPaginatedResult<EventoAvisos>> {
    return this.avisosService.encontrarAvisosEvento(
      query.eventoId,
      query,
      organizador.clienteId
    );
  }

  @ApiOperation({
    summary: 'Remove um registro de aviso baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de confirmação de sucesso da operação',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Aviso',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Delete(':id')
  async remover(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.avisosService.remover(id, organizador);
  }
}
