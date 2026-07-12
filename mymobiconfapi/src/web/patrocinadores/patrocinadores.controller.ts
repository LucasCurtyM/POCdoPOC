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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { PatrocinadoresService } from './patrocinadores.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from 'src/core/decorators/roles.decorator';
import { GetUser } from 'src/core/decorators/user.decorator';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { EventoPatrocinadores } from 'src/core/entities/evento/evento-patrocinadores.entity';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { PatrocinadorImagemInterceptor } from 'src/core/interceptors/imagem.interceptor';
import { OrderEnum, PaginacaoDto } from 'src/core/utils/paginacao.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { UpdateEventoPatrocinadoresDto } from './dto/atualizar-evento-patrocinadores.dto';
import { CriarEventoPatrocinadoresDto } from './dto/criar-evento-patrocinadores.dto';

@ApiTags('WEB - Patrocinadores')
@Controller('patrocinadores')
export class PatrocinadoresController {
  constructor(private readonly patrocinadoresService: PatrocinadoresService) {}

  @ApiOperation({
    summary: 'Cadastra um novo patrocinador de um evento',
  })
  @ApiResponse({
    status: 201,
    description: 'Retorna uma mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Post()
  async criar(
    @Body() criarEventoPatrocinadorDto: CriarEventoPatrocinadoresDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<EventoPatrocinadores> {
    return this.patrocinadoresService.criar(
      criarEventoPatrocinadorDto,
      organizador
    );
  }
  @ApiOperation({
    summary:
      'Obtém todos os patrocinadores de um evento para o organizador que solicitou a request',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna todos os registros de evento_patrocinadores baseado no id do evento',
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
  @Get('/eventos/:id')
  async encontrarPatrocinadoresEvento(
    @Param('id', new ParseUUIDPipe()) idEvento: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<EventoPatrocinadores[]> {
    return this.patrocinadoresService.encontrarPatrocinadoresEvento(
      idEvento,
      organizador.clienteId
    );
  }

  @ApiOperation({
    summary: 'Obtém todos os patrocinadores de um cliente',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna todos os registros de evento_patrocinadores baseado no id do cliente',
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
    description: 'Termo para buscar patrocinadores',
  })
  @Get()
  async encontrarPatrocinadoresCliente(
    @GetUser() organizador: ClienteOrganizadores,
    @Query() paginacaoDTO: PaginacaoDto
  ): Promise<IPaginatedResult<EventoPatrocinadores>> {
    return this.patrocinadoresService.encontrarPatrocinadoresCliente(
      organizador.clienteId,
      paginacaoDTO
    );
  }

  @ApiOperation({
    summary: 'Adiciona imagem ao patrocinador baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de confirmação de sucesso da operação.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Patrocinador',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Post(':id/imagens')
  @UseInterceptors(PatrocinadorImagemInterceptor)
  async adicionaImagemPatrocinador(
    @Param('id', new ParseUUIDPipe()) id: string,
    @UploadedFile() arquivo: Express.Multer.File,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.patrocinadoresService.adicionaImagemPatrocinador(
      id,
      arquivo,
      organizador
    );
  }

  @ApiOperation({
    summary: 'Remove imagem do patrocinador baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de confirmação de sucesso da operação.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Patrocinador',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Delete(':id/imagens')
  async removeImagemPatrocinador(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.patrocinadoresService.removeImagemPatrocinador(
      id,
      organizador.clienteId
    );
  }

  @ApiOperation({
    summary: 'Atualiza um patrocinador baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna o registro de evento com as informações atualizadas',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Patrocinador',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Patch(':id')
  async atualizar(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateEventoPatrocinadorDto: UpdateEventoPatrocinadoresDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.patrocinadoresService.atualizar(
      id,
      updateEventoPatrocinadorDto,
      organizador
    );
  }

  @ApiOperation({
    summary: 'Obtém os dados do patrocinador pelo id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna o registro de evento com as informações atualizadas',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Patrocinador',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Get(':id')
  async obtemPatrocinador(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<EventoPatrocinadores> {
    return this.patrocinadoresService.obtemPatrocinador(
      id,
      organizador.clienteId
    );
  }

  @ApiOperation({
    summary: 'Remove um registro de evento_patrocinadores baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de confirmação de sucesso da operação',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Patrocinador',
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
    return this.patrocinadoresService.remover(id, organizador);
  }
}
