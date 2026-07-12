import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ReacoesService } from './reacoes.service';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ParticipanteAuthGuard } from 'src/core/guards/participante-auth.guard';
import { AtividadeReacaoCategorias } from 'src/core/entities/atividade/atividade-reacao-categorias.entity';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { GetUser } from 'src/core/decorators/user.decorator';
import { CriarAtividadeReacoesDto } from './dto/criar-atividade-avaliacoes.dto';

@ApiTags('MOBILE - Reações')
@Controller('reacoes')
export class ReacoesController {
  constructor(private readonly reacoesService: ReacoesService) { }

  @ApiOperation({
    summary: 'Retorna os tipos de reação disponíveis',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna um array contendo as categorias de reação disponíveis',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get('categorias')
  async encontrarTodasCategorias(): Promise<AtividadeReacaoCategorias[]> {
    return this.reacoesService.encontrarReacaoCategorias();
  }

  @ApiOperation({ summary: 'Cria uma avaliação sobre um atividade' })
  @ApiResponse({
    status: 201,
    description: 'Avaliação criada com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Post()
  async createAtividadeReacao(
    @Body() createAtividadeReacao: CriarAtividadeReacoesDto,
    @GetUser() participante: Participante
  ): Promise<string> {
    return this.reacoesService.createAtividadeReacao(
      createAtividadeReacao,
      participante.id
    );
  }
}
