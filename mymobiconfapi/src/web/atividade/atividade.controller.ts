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
import { AtividadeService } from './atividade.service';
import { CriarAtividadeDto } from './dto/criar-atividade.dto';
import { AtualizarAtividadeDto } from './dto/atualizar-atividade.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { GetUser } from 'src/core/decorators/user.decorator';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { AtividadeCategorias } from 'src/core/entities/atividade/atividade-categorias.entity';
import { PaginacaoDto, OrderEnum } from 'src/core/utils/paginacao.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { Roles } from 'src/core/decorators/roles.decorator';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { GetDuvidasQueryParamsDTO } from '../duvida/dto/duvida-query-dto';
import { GetAtividadeQueryParamsDTO } from './dto/atividade-query-dto';

@ApiTags('WEB - Atividades')
@Controller('atividades')
export class AtividadeController {
  constructor(private readonly atividadeService: AtividadeService) {}

  @ApiOperation({ summary: 'Cria uma atividade em um evento' })
  @ApiResponse({
    status: 201,
    description: 'Retorna a entidade atividade criada na operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Post()
  async createAtividade(
    @Body() createAtividadeDto: CriarAtividadeDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.atividadeService.createAtividade(
      createAtividadeDto,
      organizador
    );
  }

  @ApiOperation({ summary: 'Retorna todas as atividades de um evento' })
  @ApiResponse({
    status: 200,
    description:
      'Retorna todas as entidades de atividade relacionadas ao evento',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(
    OrganizadorRolesEnum.Admin,
    OrganizadorRolesEnum.Organizador,
    OrganizadorRolesEnum.Chair
  )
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
    description: 'Termo para buscar no nome das atividades.',
  })
  @ApiQuery({
    name: 'tags',
    required: false,
    type: String,
    isArray: true,
    description: 'Filtra por uma ou mais tags (ex: ?tags=1&tags=2)',
  })
  @ApiQuery({
    name: 'dias',
    required: false,
    type: String,
    isArray: true,
    description: 'Filtra atividades por um dia específico YYYY-MM-DD',
  })
  @Get()
  async obtemAtividadesEvento(
    @Query() getAtividadesDTO: GetAtividadeQueryParamsDTO,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<IPaginatedResult<Atividade>> {
    return this.atividadeService.obtemAtividadesEvento(
      getAtividadesDTO.eventoId,
      getAtividadesDTO,
      organizador
    );
  }

  @ApiOperation({ summary: 'Retorna uma atividade baseado no id' })
  @ApiResponse({
    status: 200,
    description:
      'Retorna a entidade de atividade que corresponde ao id fornecido',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Get(':id')
  async findOneById(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<Atividade> {
    return this.atividadeService.findOneById(id, organizador);
  }

  @ApiOperation({
    summary: 'Retorna todos os registros da tabela atividade_categorias',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna um array com todas as entidades de atividade_categorias',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Get('categorias')
  async findAllCategorias(): Promise<AtividadeCategorias[]> {
    return this.atividadeService.findAllCategorias();
  }

  @ApiOperation({
    summary: 'Altera informações de uma atividade baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna a entidade de atividade com as devidas alterações',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Patch(':id')
  async updateAtividade(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateAtividadeDto: AtualizarAtividadeDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.atividadeService.updateAtividade(
      id,
      updateAtividadeDto,
      organizador
    );
  }

  @ApiOperation({ summary: 'Exclui o registro de uma atividade baseado no id' })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de sucesso de operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Delete(':id')
  async removeAtividade(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.atividadeService.removeAtividade(id, organizador);
  }
}
