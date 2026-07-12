import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { QuestionarioService } from './questionario.service';
import {
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { GetUser } from 'src/core/decorators/user.decorator';
import { ParticipanteAuthGuard } from 'src/core/guards/participante-auth.guard';
import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { EnviarRespostaRequestDto } from './dto/enviar-resposta-questionario.dto';

@ApiTags('MOBILE - Questionário')
@Controller('questionario')
export class QuestionarioController {
  constructor(private readonly questionarioService: QuestionarioService) { }

  @ApiOperation({
    summary: 'Envia as respostas de um participante para um questionário',
  })
  @ApiResponse({
    status: 201,
    description: 'Respostas enviadas com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Post(':id/respostas')
  async enviarResposta(
    @Param('id', ParseUUIDPipe) idQuestionario: string,
    @Body() respostasDto: EnviarRespostaRequestDto,
    @GetUser() participante: Participante
  ): Promise<string> {
    return this.questionarioService.enviarResposta(
      participante.id,
      idQuestionario,
      respostasDto.respostas
    );
  }

  @ApiOperation({
    summary:
      'Obtém todos os questionários e suas opções de resposta no banco de dados',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna todos os questionários baseado no id do evento e/ou no id da atividade',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get()
  async encontrarQuestionariosEvento(
    @Query('eventoId', new ParseUUIDPipe()) eventoId: string,
    @GetUser() participante: Participante,
    @Query('atividadeId') atividadeId?: string
  ): Promise<Questionario[]> {
    return await this.questionarioService.encontrarQuestionariosEvento(
      eventoId,
      participante.id,
      atividadeId
    );
  }

  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get(':id')
  @ApiOperation({
    summary:
      'Retorna os detalhes completos de um questionário (incluindo perguntas, opções e respostas do participante)',
  })
  @ApiResponse({
    status: 200,
    description: 'Detalhes do questionário com respostas do participante.',
    type: Questionario,
  })
  async obterDetalhesQuestionario(
    @Param('id', new ParseUUIDPipe()) idQuestionario: string,
    @GetUser() participante: Participante
  ): Promise<Questionario> {
    return this.questionarioService.obterDetalhesQuestionario(
      idQuestionario,
      participante.id
    );
  }
}
