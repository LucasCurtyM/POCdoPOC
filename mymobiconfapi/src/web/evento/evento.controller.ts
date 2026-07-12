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
  UseInterceptors,
  UploadedFiles,
  Query,
} from '@nestjs/common';
import { EventoService } from './evento.service';
import { EventoCacheService } from './evento-cache.service';
import { CriarEventoDto } from './dto/criar-evento.dto';
import { UpdateEventoDto } from './dto/atualizar-evento.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Evento } from '../../core/entities/evento/evento.entity';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { GetUser } from 'src/core/decorators/user.decorator';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { EventoImagemInterceptor } from 'src/core/interceptors/imagem.interceptor';
import { OrderEnum, PaginacaoDto } from '../../core/utils/paginacao.dto';
import { IPaginatedResult } from '../../core/utils/paginacao.interfaces';
import { RemoverImagensDTO } from './dto/remover-imagens.dto';
import { Roles } from 'src/core/decorators/roles.decorator';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { organizador } from 'src/core/mocks/cliente_organizador.mock';

@ApiTags('WEB - Eventos')
@Controller('eventos')
export class EventoController {
  constructor(private readonly eventoService: EventoService, private readonly eventoCacheService: EventoCacheService,)
  { }
  //[TEMPORÁRIO]
  @ApiOperation({
    summary: 'Inicializa o cache para todos os eventos sem registro',
    description: 'Executar uma única vez após o deploy. Remover o endpoint após uso.',
  })
  @ApiResponse({
    status: 201,
    description: 'Retorna quantos eventos foram inicializados e quantos já tinham registro',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Post('inicializar-caches')
  async inicializarCaches() {
    return this.eventoCacheService.inicializarCacheTodosEventos();
  }


  @ApiOperation({
    summary: 'Cadastra um evento no banco de dados',
  })
  @ApiResponse({
    status: 201,
    description: 'Retorna o registro de evento criado',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Post()
  async criar(
    @Body() criarEventoDto: CriarEventoDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<Evento> {
    return this.eventoService.criar(organizador, criarEventoDto);
  }

  @ApiOperation({
    summary: 'Obtém todos os eventos do cliente',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna todos os registros de evento baseado no id do cliente',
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
    description: 'Termo para buscar evento',
  })
  @Get()
  async encontrarEventosCliente(
    @GetUser() organizador: ClienteOrganizadores,
    @Query() paginacaoDTO: PaginacaoDto
  ): Promise<IPaginatedResult<Evento>> {
    const { clienteId } = organizador;
    return this.eventoService.encontrarEventosCliente(clienteId, paginacaoDTO);
  }

  @ApiOperation({
    summary: 'Retorna todas as datas (dias) do evento, do início ao fim',
  })
  @ApiResponse({
    status: 200,
    description: 'Array com as datas em formato YYYY-MM-DD',
    type: [String],
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Evento',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(
    OrganizadorRolesEnum.Admin,
    OrganizadorRolesEnum.Organizador,
    OrganizadorRolesEnum.Chair
  )
  @Get(':id/datas')
  async getDatasEvento(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string[]> {
    return this.eventoService.getDatasEvento(id, organizador.clienteId);
  }

  @ApiOperation({
    summary: 'Obtém um registro de evento baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna o respectivo evento para um dado id',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Evento',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Get(':id')
  async encontrarUmPorId(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<Evento> {
    return this.eventoService.encontrarUmPorId(id, organizador.clienteId);
  }

  @ApiOperation({
    summary: 'Atualiza um registro de evento baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna o registro de evento com as informações atualizadas',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Evento',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Patch(':id')
  async atualizar(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateEventoDto: UpdateEventoDto,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.eventoService.atualizar(id, updateEventoDto, organizador);
  }

  @ApiOperation({
    summary: 'Adiciona imagens ao evento baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de confirmação de sucesso da operação.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Evento',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Post(':id/imagens')
  @UseInterceptors(EventoImagemInterceptor)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  async adicionaImagemEvento(
    @Param('id', new ParseUUIDPipe()) id: string,
    @UploadedFiles() arquivos: Array<Express.Multer.File>,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.eventoService.adicionaImagensEvento(id, arquivos, organizador);
  }

  @ApiOperation({
    summary:
      'Remove imagens do evento baseado no id do evento e no id das imagens',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de confirmação de sucesso da operação.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Evento',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Delete(':id/imagens')
  @UseInterceptors(EventoImagemInterceptor)
  async removeImagensEvento(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() removerImagensDto: RemoverImagensDTO,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.eventoService.removeImagensEvento(
      id,
      removerImagensDto,
      organizador.clienteId
    );
  }

  @ApiOperation({
    summary: 'Remove um registro de evento baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de confirmação de sucesso da operação',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Evento',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Delete(':id')
  async removerEvento(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.eventoService.removerEvento(id, organizador);
  }

  @ApiOperation({
    summary: 'Inativa (remove logicamente) um registro de evento baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de confirmação de sucesso da operação',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Evento',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Patch(':id/status')
  async inativar(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.eventoService.inativar(id, organizador);
  }

  @ApiOperation({
    summary: "Atualiza (troca) o código de um evento",
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de confirmação de sucesso da operação',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Evento',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Patch(':id/codigo')
  async atualizarCodigo(
    @Param('id', new ParseUUIDPipe()) id:string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.eventoService.atualizarCodigo(id, organizador);
  }
}
