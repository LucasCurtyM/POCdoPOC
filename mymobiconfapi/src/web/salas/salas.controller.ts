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
  UseGuards,
} from '@nestjs/common';
import { SalasService } from './salas.service';
import { EnderecoEventoLugares } from '../../core/entities/endereco/endereco-evento-lugares.entity';
import { GetSalasQueryParamsDto } from './dto/get-salas-query-params.dto';
import { AtualizarEnderecoEventoLugarDto } from './dto/atualizar-endereco-evento-lugar.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProduces,
  ApiResponse,
  ApiTags,
  ApiQuery,
} from '@nestjs/swagger';
import { Roles } from 'src/core/decorators/roles.decorator';
import { GetUser } from 'src/core/decorators/user.decorator';
import { CriarEnderecoEventoLugarDto } from './dto/criar-endereco-evento-lugar.dto';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';

@ApiTags('WEB - Salas')
@Controller('salas')
export class SalasController {
  constructor(private readonly salasService: SalasService) {}

  @ApiOperation({ summary: 'Cria um lugar da atividade de um evento' })
  @ApiResponse({
    status: 201,
    description: 'Retorna a entidade endereco_evento_lugar criada na operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Post()
  async createEnderecoLugar(
    @Body() createLugarDto: CriarEnderecoEventoLugarDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<EnderecoEventoLugares> {
    return this.salasService.createEnderecoLugar(createLugarDto, organizador);
  }

  @ApiOperation({ summary: 'Atualiza um lugar da atividade de um evento' })
  @ApiResponse({
    status: 200,
    description: 'Retorna a entidade endereco_evento_lugar atualizada',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Patch(':id')
  async updateLugar(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateLugarDto: AtualizarEnderecoEventoLugarDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<EnderecoEventoLugares> {
    return this.salasService.updateLugar(id, updateLugarDto, organizador);
  }

  @ApiOperation({
    summary: 'Obtem todos os lugares para um dado endereco',
  })
  @ApiResponse({
    status: 200,
    description: 'Obtem todos os lugares para um dado endereco',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Get()
  async obtemLugaresPorEndereco(
    @Query() query: GetSalasQueryParamsDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<IPaginatedResult<EnderecoEventoLugares>> {
    return this.salasService.findAllLugares(query, organizador.clienteId);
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
  async removeLugar(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.salasService.removeLugar(id, organizador);
  }

  @ApiProduces('application/pdf')
  @ApiBearerAuth('access-token')
  @Get(':id/qrcode')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  async getQrCodeLugar(
    @Param('id', new ParseUUIDPipe()) lugarId: string,
    @Query('eventoId', new ParseUUIDPipe()) eventoId: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<StreamableFile> {
    const { buffer, filename } = await this.salasService.getQrCodeSala(
      lugarId,
      eventoId,
      organizador.clienteId
    );
    
    return new StreamableFile(buffer, {
      type: 'application/pdf',
      disposition: `attachment; filename="${filename}"`,
    });
  }

  @ApiOperation({
    summary: 'Gera a interface de sinalização digital 16:9 para uma Sala',
  })
  @ApiQuery({ name: 'eventoId', description: 'ID do Evento', required: true })
  @Get(':id/exibir')
  @Header('Content-Type', 'text/html')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  async exibirSala(
    @Param('id', new ParseUUIDPipe()) lugarId: string,
    @Query('eventoId', new ParseUUIDPipe()) eventoId: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.salasService.exibirSalaHtml(lugarId, eventoId, organizador);
  }
}
