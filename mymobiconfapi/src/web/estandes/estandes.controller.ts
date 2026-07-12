import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { EstandesService } from './estandes.service';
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
import { EventoEstandes } from 'src/core/entities/evento/evento-estandes.entity';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { EstandeImagemInterceptor } from 'src/core/interceptors/imagem.interceptor';
import { OrderEnum, PaginacaoDto } from 'src/core/utils/paginacao.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { UpdateEventoEstandesDto } from './dto/atualizar-evento-estandes.dto';
import { CriarEventoEstandesDto } from './dto/criar-evento-estandes.dto';

@ApiTags('WEB - Estandes')
@Controller('estandes')
export class EstandesController {
  constructor(private readonly estandesService: EstandesService) {}

  @ApiOperation({
    summary: 'Cadastra um novo estande para um evento',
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
    @Body() criarEventoEstandesDto: CriarEventoEstandesDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<EventoEstandes> {
    return this.estandesService.criar(criarEventoEstandesDto, organizador);
  }

  @ApiOperation({
    summary:
      'Obtém todos os estandes de um evento para o organizador que solicitou a request',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna todos os registros de evento_estandes baseado no id do evento paginado',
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
  async encontrarEstandesEvento(
    @Param('id', new ParseUUIDPipe()) idEvento: string,
    @GetUser() organizador: ClienteOrganizadores,
    @Query() paginacaoDTO: PaginacaoDto
  ): Promise<IPaginatedResult<EventoEstandes>> {
    return this.estandesService.encontrarEstandesEvento(
      idEvento,
      organizador.clienteId,
      paginacaoDTO
    );
  }

  @ApiOperation({
    summary: 'Adiciona imagem ao estande baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de confirmação de sucesso da operação.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Estande',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Post(':id/imagens')
  @UseInterceptors(EstandeImagemInterceptor)
  async adicionaImagemEstande(
    @Param('id', new ParseUUIDPipe()) id: string,
    @UploadedFile() arquivo: Express.Multer.File,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.estandesService.adicionaImagemEstande(id, arquivo, organizador);
  }

  @ApiOperation({
    summary: 'Remove imagem do estande baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de confirmação de sucesso da operação.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Estande',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Delete(':id/imagens')
  async removeImagemEstande(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.estandesService.removeImagemEstande(id, organizador.clienteId);
  }

  @ApiOperation({
    summary: 'Atualiza um estande baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem com o resultado.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Estande',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Patch(':id')
  async atualizar(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateEventoEstandesDto: UpdateEventoEstandesDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.estandesService.atualizar(
      id,
      updateEventoEstandesDto,
      organizador
    );
  }

  @ApiOperation({
    summary: 'Obtém os dados do estande pelo id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna o registro do estande com as informações',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Estande',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Get(':id')
  async obtemEstande(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<EventoEstandes> {
    return this.estandesService.obtemEstande(id, organizador.clienteId);
  }

  @ApiOperation({
    summary: 'Remove um estande baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de sucesso',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Estande',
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
    return this.estandesService.remover(id, organizador);
  }

  @ApiOperation({ summary: 'Gera o PDF com QR Code de check-in do estande' })
  @ApiResponse({ status: 200, description: 'Retorna um PDF para download.' })
  @ApiParam({
    name: 'id',
    description: 'ID do Estande',
    type: 'string',
    format: 'uuid',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Get(':id/qrcode')
  async getQrCodeEstande(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<StreamableFile> {
    const { buffer, filename } = await this.estandesService.getQrCodeEstande(
      id,
      organizador
    );
    return new StreamableFile(buffer, {
      type: 'application/pdf',
      disposition: `attachment; filename="${filename}"`,
    });
  }

  @ApiOperation({
    summary: 'Gera a interface de sinalização digital 16:9 para um Estande',
  })
  @ApiParam({ name: 'id', description: 'ID do Estande' })
  @Get(':id/exibir')
  @Header('Content-Type', 'text/html')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  async exibirEstande(
    @Param('id', new ParseUUIDPipe()) estandeId: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.estandesService.exibirEstandeHtml(estandeId, organizador);
  }
}
