import {
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ComentariosService } from './comentarios.service';
import {
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from 'src/core/decorators/roles.decorator';
import { GetUser } from 'src/core/decorators/user.decorator';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { EventoComentarios } from 'src/core/entities/evento/evento-comentarios.entity';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { OrderEnum } from 'src/core/utils/paginacao.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { GetComentariosQueryParamsDTO } from './dto/get-comentarios-query.dto';

@ApiTags('WEB - Comentarios')
@Controller('comentarios')
export class ComentariosController {
  constructor(private readonly comentariosService: ComentariosService) {}
  @ApiOperation({
    summary:
      'Obtém todos os comentários feitos em um evento para o organizador',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna todos os comentários baseado no id do evento',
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
    description: 'Termo para buscar comentarios',
  })
  @Get()
  async encontrarComentariosEvento(
    @Query() query: GetComentariosQueryParamsDTO,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<IPaginatedResult<EventoComentarios>> {
    return this.comentariosService.encontrarComentariosEvento(
      query.eventoId,
      query,
      organizador.clienteId
    );
  }

  @ApiOperation({
    summary:
      'Remove um comentário feito no evento do organizador que fez a request',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de confirmação de sucesso da operação',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do Comentário',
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
    return this.comentariosService.remover(id, organizador);
  }
}
