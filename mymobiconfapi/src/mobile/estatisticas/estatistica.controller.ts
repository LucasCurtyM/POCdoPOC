import { Controller, Get, UseGuards, Query, ParseUUIDPipe } from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { EstatisticaService } from './estatistica.service';
import { GetUser } from 'src/core/decorators/user.decorator';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { EstatisticaParticipanteReturn } from './interface/estatistica-participante';
import { ParticipanteAuthGuard } from 'src/core/guards/participante-auth.guard';

@ApiTags('MOBILE - Estatística')
@Controller('estatistica')
export class EstatisticaController {
  constructor(private readonly estatisticaService: EstatisticaService) { }

  @ApiOperation({
    summary: 'Obtem todas as estatísticas do participante em um evento',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna as estatísticas completas do participante',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get()
  async getEstatisticasCompletas(
    @Query('eventoId', ParseUUIDPipe) eventoId: string,
    @GetUser() participante: Participante
  ): Promise<EstatisticaParticipanteReturn> {
    return this.estatisticaService.getEstatisticasCompletas(
      eventoId,
      participante.id
    );
  }
}
