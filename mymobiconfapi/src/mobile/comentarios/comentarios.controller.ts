import {
  Controller,
  Post,
  Body,
  UseGuards,
  Param,
  Get,
  Query,
  DefaultValuePipe,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { GetUser } from 'src/core/decorators/user.decorator';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { CriarAtividadeComentarioDto } from './dto/criar-atividade-comentario.dto';
import { AtividadeComentarios } from 'src/core/entities/atividade/atividade-comentarios.entity';
import { ParticipanteAuthGuard } from 'src/core/guards/participante-auth.guard';
import { ComentariosService } from './comentarios.service';
import { EventoComentarios } from 'src/core/entities/evento/evento-comentarios.entity';
import { CriarEventoComentarioDto } from './dto/criar-evento-comentarios.dto';
import { UpdateEventoComentarioDto } from './dto/atualizar-evento-comentarios.dto';

@ApiTags('MOBILE - Comentários')
@Controller('comentarios')
export class ComentariosController {
  constructor(private readonly comentariosService: ComentariosService) { }

  @ApiOperation({
    summary: 'Cria um novo comentário sobre uma atividade',
  })
  @ApiResponse({
    status: 201,
    description: 'Comentário criado com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Post('atividades/:atividadeId')
  async criarComentarioAtividade(
    @Param('atividadeId', ParseUUIDPipe) atividadeId: string,
    @Body() criarComentarioAtividadeDto: CriarAtividadeComentarioDto,
    @GetUser() participante: Participante
  ): Promise<string> {
    return this.comentariosService.criarComentarioAtividade(
      criarComentarioAtividadeDto,
      participante.id,
      atividadeId
    );
  }

  @ApiOperation({
    summary: 'Lista de comentários de uma atividade',
    description: 'Retorna comentários com suporte a paginação opcional',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Número da página (default: 1)',
    type: Number,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Quantidade de itens por página (default: 10)',
    type: Number,
  })
  @ApiQuery({
    name: 'order',
    required: false,
    description: 'Ordenação (ASC ou DESC, default: DESC)',
    enum: ['ASC', 'DESC'],
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get('atividades/:atividadeId')
  async listarComentariosAtividade(
    @Param('atividadeId', ParseUUIDPipe) atividadeId: string,
    @GetUser() participante: Participante,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page?: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit?: number,
    @Query('order') order?: 'ASC' | 'DESC'
  ) {
    return this.comentariosService.obtemComentariosParticipanteAtividade(
      atividadeId,
      participante.id,
      page,
      limit,
      order
    );
  }

  @ApiOperation({
    summary: 'Dar like em um comentário de atividade',
  })
  @ApiResponse({
    status: 200,
    description: 'Avaliação registrada com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @HttpCode(200)
  @Post(':comentarioId/likes')
  async avaliarComentarioAtividade(
    @Param('comentarioId', ParseUUIDPipe) comentarioId: string,
    @GetUser() participante: Participante
  ): Promise<string> {
    return this.comentariosService.avaliarComentarioAtividade(
      comentarioId,
      participante.id
    );
  }

  @ApiOperation({
    summary: 'Cria um novo comentário sobre um evento',
  })
  @ApiResponse({
    status: 201,
    description: 'Comentário criado com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Post('eventos/:eventoId')
  async criarComentarioEvento(
    @Param('eventoId', ParseUUIDPipe) eventoId: string,
    @Body() criarEventoComentariosDto: CriarEventoComentarioDto,
    @GetUser() participante: Participante
  ): Promise<EventoComentarios> {
    return this.comentariosService.criarComentarioEvento(
      criarEventoComentariosDto,
      participante.id,
      eventoId
    );
  }

  @ApiOperation({
    summary: 'Obtém todos os comentários feitos pelo participante em um evento',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna todos os comentários baseado no id do participante',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get('eventos/:eventoId/me')
  async encontrarComentariosParticipanteEvento(
    @Param('eventoId', ParseUUIDPipe) eventoId: string,
    @GetUser() participante: Participante
  ): Promise<EventoComentarios[]> {
    return this.comentariosService.listarComentariosEvento(
      participante.id,
      eventoId
    );
  }

  @ApiOperation({
    summary: 'Atualiza um comentário baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Comentário atualizado com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Patch(':comentarioId')
  async atualizarComentarioEvento(
    @Param('comentarioId', ParseUUIDPipe) comentarioId: string,
    @Body() updateEventoComentariosDto: UpdateEventoComentarioDto,
    @GetUser() participante: Participante
  ): Promise<string> {
    return this.comentariosService.atualizarComentarioEvento(
      comentarioId,
      updateEventoComentariosDto,
      participante.id
    );
  }

  @ApiOperation({
    summary: 'Remove um comentário feito pelo participante',
  })
  @ApiResponse({
    status: 204,
    description: 'Comentário removido com sucesso',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Delete(':comentarioId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removerComentarioEvento(
    @Param('comentarioId', ParseUUIDPipe) comentarioId: string,
    @GetUser() participante: Participante
  ): Promise<void> {
    await this.comentariosService.removerComentarioEvento(
      comentarioId,
      participante.id
    );
  }
}
