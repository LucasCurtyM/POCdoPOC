import { Controller, Get, ParseUUIDPipe, UseGuards, Query } from '@nestjs/common';
import { AvisosService } from './avisos.service';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { EventoAvisos } from 'src/core/entities/evento/evento-avisos.entity';
import { ParticipanteAuthGuard } from 'src/core/guards/participante-auth.guard';

@ApiTags('MOBILE - Avisos')
@Controller('avisos')
export class AvisosController {
  constructor(private readonly avisosService: AvisosService) { }

  @ApiOperation({
    summary: 'Obtém todos os avisos do evento',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna todos os registros de aviso baseado no id do evento',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get()
  async encontrarAvisosEvento(
    @Query('eventoId', new ParseUUIDPipe()) eventoId: string
  ): Promise<EventoAvisos[]> {
    return this.avisosService.encontrarAvisosEvento(eventoId);
  }
}
