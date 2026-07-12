import {
  Controller,
  Get,
  Param,
  Delete,
  Patch,
  UseGuards,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { DuvidaService } from './duvida.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { GetUser } from 'src/core/decorators/user.decorator';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { Duvida } from '../../core/entities/duvida/duvida.entity';
import { ClienteOrganizadores } from '../../core/entities/cliente/cliente-organizadores.entity';
import { OrderEnum } from 'src/core/utils/paginacao.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { GetDuvidasQueryParamsDTO } from './dto/duvida-query-dto';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { Roles } from 'src/core/decorators/roles.decorator';

@ApiTags('WEB - Duvidas')
@Controller('duvidas')
export class DuvidaController {
  constructor(private readonly duvidaService: DuvidaService) {}

  @ApiOperation({
    summary:
      'Obtém todas as dúvidas de um participante sobre o evento ou atividade no banco de dados',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna todas as dúvidas de um participante baseadas no id do evento',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @ApiQuery({
    name: 'atividadeId',
    required: false,
    type: String,
    description:
      'Id da atividade para filtrar as dúvidas. Se for vazio e eventoId for vazio, retorna erro.',
  })
  @ApiQuery({
    name: 'eventoId',
    required: false,
    type: String,
    description: 'Id do evento para filtrar as dúvidas.',
  })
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
    description: 'Termo para buscar no texto das dúvidas.',
  })
  @Get()
  async findAllDuvidas(
    @Query() getDuvidasDTO: GetDuvidasQueryParamsDTO,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<IPaginatedResult<Duvida>> {
    return this.duvidaService.findAllDuvidas(getDuvidasDTO, organizador);
  }

  @ApiOperation({ summary: 'Obtém a dúvida do participante baseado no id' })
  @ApiResponse({
    status: 200,
    description: 'Retorna o respectivo registro baseado no id',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(
    OrganizadorRolesEnum.Admin,
    OrganizadorRolesEnum.Organizador,
    OrganizadorRolesEnum.Chair
  )
  @Get(':id')
  async findOneById(
    @Param('id', new ParseUUIDPipe()) idDuvida: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<Duvida> {
    return this.duvidaService.findOneById(idDuvida, organizador);
  }

  @ApiOperation({
    summary: 'Rota para o organizador remover uma dúvida do seu evento',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna mensagem de sucesso da operação realizada',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Delete(':id')
  async removeDuvida(
    @Param('id', new ParseUUIDPipe()) idDuvida: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.duvidaService.removeDuvida(idDuvida, organizador);
  }

  @ApiOperation({
    summary: 'Alterna o status de leitura da dúvida',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna mensagem de sucesso da operação realizada',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(
    OrganizadorRolesEnum.Admin,
    OrganizadorRolesEnum.Organizador,
    OrganizadorRolesEnum.Chair
  )
  @Patch(':id/status')
  async alternarStatusDuvida(
    @Param('id', new ParseUUIDPipe()) idDuvida: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.duvidaService.alternarStatusDuvida(idDuvida, organizador);
  }
}
