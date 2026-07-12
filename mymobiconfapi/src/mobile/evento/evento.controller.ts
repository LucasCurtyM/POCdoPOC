import {
  Controller,
  Get,
  Param,
  UseGuards,
  ParseUUIDPipe,
  ParseIntPipe,
  Delete,
  Post,
  Query,
  Body,
} from '@nestjs/common';
import { EventoService } from './evento.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Evento } from '../../core/entities/evento/evento.entity';
import { ParticipanteAuthGuard } from 'src/core/guards/participante-auth.guard';
import { GetUser } from 'src/core/decorators/user.decorator';
import { EventoPatrocinadores } from '../../core/entities/evento/evento-patrocinadores.entity';
import { EventoComentarios } from '../../core/entities/evento/evento-comentarios.entity';
import { Participante } from '../../core/entities/participante/participante.entity';
import { EventoAvisos } from '../../core/entities/evento/evento-avisos.entity';
import { Questionario } from '../../core/entities/questionario/questionario.entity';
import { MissaoParticipante } from '../../core/entities/gamificacao/missao-participante.entity';
import { AtividadeRawResult } from './interface/AtividadeRawResult';
import { SubscribeEventoDto } from './dto/entrar-evento.dto';
import { IEventoInfo } from './interface/evento-info';

@ApiTags('MOBILE - Evento')
@Controller('evento')
export class EventoController {
  constructor(private readonly eventoService: EventoService) {}

  @ApiOperation({
    summary: 'Obtém todos os eventos disponíveis sem token',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna todos os eventos disponíveis',
  })
  @ApiQuery({
    name: 'name',
    required: false,
    type: String,
    description: 'Nome do evento (search)',
  })
  @Get('publicos')
  async encontrarEventosPublicos(
    @Query('nome') nome: string
  ): Promise<IEventoInfo[]> {
    return this.eventoService.encontrarEventosPublicos(nome);
  }

  @ApiOperation({
    summary:
      'Obtém todos os eventos disponíveis, diferenciando quais o participante está inscritos',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna todos os eventos disponíveis',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get()
  async encontrarEventosParticipante(
    @GetUser() participante: Participante
  ): Promise<{ eventos: IEventoInfo[]; eventosInscritos: IEventoInfo[] }> {
    return this.eventoService.encontrarEventosParticipante(participante.id);
  }

  @ApiOperation({
    summary: 'Obtém os dados da tela inicial do evento no mobile',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna um conjunto de dados a respeito do evento',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get(':id/home')
  async obtemDadosHome(
    @Param('id', new ParseUUIDPipe()) eventoId: string,
    @GetUser() participante: Participante
  ): Promise<{
    atividades: AtividadeRawResult[];
    patrocinadores: EventoPatrocinadores[];
    opinioes: EventoComentarios[];
    questionarios: Questionario[];
    missoes: MissaoParticipante[];
    avisos: EventoAvisos[];
  }> {
    return this.eventoService.obtemDadosHome(eventoId, participante.id);
  }

  @ApiOperation({
    summary: 'Inscreve o participante que fez a request em um evento',
  })
  @ApiResponse({
    status: 201,
    description: 'Inscrição realizada com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Post(':id/inscricao')
  async subscribeEvento(
    @Param('id', new ParseUUIDPipe()) eventoId: string,
    @GetUser() participante: Participante,
    @Body() entrarEventoDto: SubscribeEventoDto
  ): Promise<string> {
    return this.eventoService.subscribeEvento(
      eventoId,
      participante,
      entrarEventoDto
    );
  }

  @ApiOperation({
    summary: 'Desinscreve o participante que fez a request de um evento',
  })
  @ApiResponse({
    status: 200,
    description: 'Inscrição removida com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Delete(':id/inscricao')
  async unsubscribeEvento(
    @Param('id', new ParseUUIDPipe()) eventoId: string,
    @GetUser() participante: Participante
  ): Promise<string> {
    return this.eventoService.unsubscribeEvento(eventoId, participante.id);
  }

  @ApiOperation({
    summary: 'Obtém a versão da cache do evento',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna a versão da cache do evento.',
  })
  @UseGuards(ParticipanteAuthGuard)
  @Get(':id/cache-version')
  async obterCacheVersion(
    @Param('id', new ParseUUIDPipe()) eventoId: string
  ): Promise<number> {
    return this.eventoService.obterCacheVersion(eventoId);
  }
}
