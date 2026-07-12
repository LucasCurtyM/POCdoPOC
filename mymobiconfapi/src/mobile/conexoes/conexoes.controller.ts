import { Body, Controller, Get, Patch, Post, UseGuards, Param, ParseUUIDPipe } from '@nestjs/common';
import { ConexoesService } from './conexoes.service';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ParticipanteAuthGuard } from 'src/core/guards/participante-auth.guard';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { GetUser } from 'src/core/decorators/user.decorator';
import { EnviarSolicitacaoConexaoDTO } from './dto/enviar-solicitatao-conexao.dto';
import { ResponderSolicitacaoConexaoDTO } from './dto/responder-solicitacao-conexao.dto';

@ApiTags('MOBILE - Conexões')
@Controller('conexoes')
export class ConexoesController {
  constructor(private readonly conexoesService: ConexoesService) { }

  @ApiOperation({
    summary: 'Salva o token para notificações remotas',
  })
  @ApiResponse({
    status: 201,
    description: 'Solicitação enviada com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Post('/solicitacoes')
  async enviaSolicitacaoConexao(
    @GetUser() participante: Participante,
    @Body() enviarSolicitacaoConexaoDTO: EnviarSolicitacaoConexaoDTO
  ): Promise<string> {
    return this.conexoesService.enviarSolicitacaoConexao(
      participante,
      enviarSolicitacaoConexaoDTO
    );
  }

  @ApiOperation({
    summary: 'Aceita ou Recusa uma solicitação de conexão',
  })
  @ApiResponse({
    status: 200,
    description: 'Solicitação respondida com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Patch('/solicitacoes/:id')
  async respondeSolicitacaoConexao(
    @Param('id', ParseUUIDPipe) id: string,
    @GetUser() participante: Participante,
    @Body() responderSolicitacaoConexao: ResponderSolicitacaoConexaoDTO
  ): Promise<string> {
    responderSolicitacaoConexao.id = id;
    return this.conexoesService.responderSolicitacaoConexao(
      participante,
      responderSolicitacaoConexao
    );
  }

  @ApiOperation({
    summary: 'Obtém as conexões do participante',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna a lista de conexões.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get()
  async getConexoes(@GetUser() participante: Participante) {
    return this.conexoesService.getConexoes(participante);
  }
}
