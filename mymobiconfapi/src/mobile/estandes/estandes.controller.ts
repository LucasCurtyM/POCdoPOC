import { Controller, Get, ParseUUIDPipe, UseGuards, Query } from '@nestjs/common';
import { EstandesService } from './estandes.service';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ParticipanteAuthGuard } from 'src/core/guards/participante-auth.guard';
import { EventoEstandes } from 'src/core/entities/evento/evento-estandes.entity';
import { GetUser } from 'src/core/decorators/user.decorator';
import { Participante } from 'src/core/entities/participante/participante.entity';

import { IEstandeVisitado } from './interface/estande-visitado.interface';

@ApiTags('MOBILE - Estandes')
@Controller('estandes')
export class EstandesController {
  constructor(private readonly estandesService: EstandesService) { }

  @ApiOperation({
    summary: 'Obtém todos os estandes de um evento para o participante',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna a lista de estandes do evento com status de visita',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          estande: { $ref: '#/components/schemas/EventoEstandes' },
          visitado: { type: 'boolean' },
        },
      },
    },
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get()
  async encontrarPorEvento(
    @Query('eventoId', new ParseUUIDPipe()) eventoId: string,
    @GetUser() participante: Participante
  ): Promise<IEstandeVisitado[]> {
    return this.estandesService.encontrarPorEvento(eventoId, participante.id);
  }
}
