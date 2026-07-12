import { Controller, Get, ParseUUIDPipe, UseGuards, Query } from '@nestjs/common';
import { PatrocinadoresService } from './patrocinadores.service';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ParticipanteAuthGuard } from 'src/core/guards/participante-auth.guard';
import { EventoPatrocinadores } from 'src/core/entities/evento/evento-patrocinadores.entity';

@ApiTags('MOBILE - Patrocinadores')
@Controller('patrocinadores')
export class PatrocinadoresController {
  constructor(private readonly patrocinadoresService: PatrocinadoresService) { }

  @ApiOperation({
    summary:
      'Obtém todos os patrocinadores de um evento para o participante que solicitou a request',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna todos os registros de evento_patrocinadores baseado no id do evento',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get()
  async encontrarPatrocinadoresPorEventoMobile(
    @Query('eventoId', new ParseUUIDPipe()) eventoId: string
  ): Promise<EventoPatrocinadores[]> {
    return this.patrocinadoresService.encontrarPatrocinadoresPorEventoMobile(eventoId);
  }
}
