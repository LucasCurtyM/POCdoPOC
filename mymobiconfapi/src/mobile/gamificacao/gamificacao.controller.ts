import {
  Controller,
  Get,
  ParseUUIDPipe,
  UseGuards,
  Query,
} from '@nestjs/common';
import { GamificacaoService } from './gamificacao.service';
import { GetUser } from '../../core/decorators/user.decorator';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { ParticipanteAuthGuard } from 'src/core/guards/participante-auth.guard';

@ApiTags('MOBILE - Gamificação')
@Controller('gamificacao')
export class GamificacaoController {
  constructor(private readonly gamificacaoService: GamificacaoService) { }

  @ApiOperation({ summary: 'Get para a tela de missões no participante' })
  @ApiResponse({
    status: 200,
    description: 'Retorna missões e progresso do participante nas mesmas',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get()
  async obtemGamificacaoParticipante(
    @Query('eventoId', new ParseUUIDPipe()) eventoId: string,
    @GetUser() participante: Participante
  ) {
    return await this.gamificacaoService.obtemGamificacaoParticipante(
      participante.id,
      eventoId
    );
  }
}
