import {
  Controller,
  Post,
  Body,
  UseGuards,
  Param,
  Get,
  ParseUUIDPipe,
  Delete,
  Query,
  HttpCode,
} from '@nestjs/common';
import { AtividadeService } from './atividade.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { GetUser } from 'src/core/decorators/user.decorator';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { ParticipanteAuthGuard } from 'src/core/guards/participante-auth.guard';
import { AtividadeRawResult } from './interface/AtividadeRawResult';

@ApiTags('MOBILE - Atividade')
@Controller('atividade')
export class AtividadeController {
  constructor(private readonly atividadeService: AtividadeService) { }

  @ApiOperation({
    summary:
      'Retorna todas as atividades inscritas e não inscritas pelo participante que fez a request de um evento',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna um objeto contendo as atividades inscritas e não inscritas pelo participante',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get()
  async encontrarTodasPorParticipante(
    @Query('eventoId', new ParseUUIDPipe()) eventoId: string,
    @GetUser() participante: Participante
  ) {
    return this.atividadeService.encontrarTodasPorParticipante(
      eventoId,
      participante.id
    );
  }

  @ApiOperation({
    summary: 'Inscreve o participante que fez a request em uma atividade',
  })
  @ApiResponse({
    status: 201,
    description: 'Inscrição realizada com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Post('/:id/inscricao')
  async subscribeAtividade(
    @Param('id', new ParseUUIDPipe()) atividadeId: string,
    @GetUser() participante: Participante
  ): Promise<string> {
    return this.atividadeService.subscribeAtividade(
      atividadeId,
      participante.id
    );
  }

  @ApiOperation({
    summary: 'Desinscreve o participante que fez a request de uma atividade',
  })
  @ApiResponse({
    status: 200,
    description: 'Inscrição removida com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Delete('/:id/inscricao')
  async unsubscribeAtividade(
    @Param('id', new ParseUUIDPipe()) atividadeId: string,
    @GetUser() participante: Participante
  ): Promise<string> {
    return this.atividadeService.unsubscribeAtividade(
      atividadeId,
      participante.id
    );
  }
}
