import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { GamificacaoService } from './gamificacao.service';
import { ConfigurarGamificacaoDto } from './dto/configura-gamificacao.dto';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { GetUser } from '../../core/decorators/user.decorator';
import { ClienteOrganizadores } from '../../core/entities/cliente/cliente-organizadores.entity';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { OrderEnum, PaginacaoDto } from '../../core/utils/paginacao.dto';
import { IPaginatedResult } from '../../core/utils/paginacao.interfaces';
import { Gamificacao } from '../../core/entities/gamificacao/gamificacao.entity';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { Roles } from 'src/core/decorators/roles.decorator';

@ApiTags('WEB - Gamificação')
@Controller('gamificacao')
export class GamificacaoController {
  constructor(private readonly gamificacaoService: GamificacaoService) {}

  @ApiOperation({ summary: 'Configuração da gamificação para um dado evento' })
  @ApiResponse({
    status: 201,
    description: 'Retorna mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @Patch('/eventos/:eventoId/configuracao')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  async configurarGamificacao(
    @Body() configDto: ConfigurarGamificacaoDto,
    @Param('eventoId', new ParseUUIDPipe()) eventoId: string,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return await this.gamificacaoService.configurarGamificacao(
      configDto,
      eventoId,
      organizador
    );
  }

  @ApiOperation({ summary: 'Reconfiguração da gamificação para um dado evento, recriando as missões de todos os participantes.' })
  @ApiResponse({
    status: 200,
    description: 'Retorna mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @Patch('/eventos/:eventoId/reconfiguracao')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  async reconfigurarGamificacao(
    @Body() configDto: ConfigurarGamificacaoDto,
    @Param('eventoId', new ParseUUIDPipe()) eventoId: string,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return await this.gamificacaoService.reconfigurarGamificacao(
      configDto,
      eventoId,
      organizador
    );
  }

  @ApiOperation({ summary: 'Obtém tipos missões disponíveis para gamificação' })
  @ApiResponse({
    status: 200,
    description: 'Retorna categorias de missão',
  })
  @ApiBearerAuth('access-token')
  @Get('/categorias-missoes')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  async obtemCategoriasMissao() {
    return this.gamificacaoService.obtemCategoriasMissao();
  }

  @ApiOperation({
    summary: 'Obtém dados de configuração de uma gamificação',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna dados de configuração para um dado id de gamificação',
  })
  @ApiBearerAuth('access-token')
  @Get(':id')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  async obtemGamificacao(
    @Param('id', new ParseUUIDPipe()) gamificacaoId: string,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.gamificacaoService.getGamificacao(
      gamificacaoId,
      organizador.clienteId
    );
  }

  @ApiOperation({
    summary: 'Obtém gamificações para um dado evento',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna lista de gamificação do evento',
  })
  @ApiBearerAuth('access-token')
  @Get()
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @ApiQuery({
    name: 'eventoId',
    required: true,
    type: String,
    description: 'ID do Evento',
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
    description: 'Termo para buscar premio na gamificações',
  })
  async obtemGamificacoes(
    @Query('eventoId', new ParseUUIDPipe()) eventoId: string,
    @Query() paginacaoDTO: PaginacaoDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<IPaginatedResult<Gamificacao>> {
    return this.gamificacaoService.getGamificacoes(
      eventoId,
      paginacaoDTO,
      organizador.clienteId
    );
  }

  @ApiOperation({
    summary: 'Remove a configuração de gamificação do evento',
  })
  @ApiResponse({
    status: 201,
    description: 'Retorna mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @Delete(':id')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  async removerGamificacao(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.gamificacaoService.removerGamificacao(
      id,
      organizador.clienteId
    );
  }

  @ApiOperation({
    summary: 'Remove a configuração de gamificação do evento completamente (Hard Delete)',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @Delete(':id/completo')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  async removerGamificacaoCompleto(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.gamificacaoService.removerGamificacaoCompleto(
      id,
      organizador.clienteId
    );
  }
}
