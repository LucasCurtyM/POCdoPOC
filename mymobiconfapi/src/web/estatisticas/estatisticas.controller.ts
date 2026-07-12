import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ParseUUIDPipe } from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { EstatisticaService } from './estatisticas.service';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { GetUser } from 'src/core/decorators/user.decorator';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { Roles } from 'src/core/decorators/roles.decorator';

@ApiTags('WEB - Estatísticas')
@Controller('estatisticas')
export class EstatisticaController {
  constructor(private readonly estatisticaService: EstatisticaService) {}

  @ApiOperation({
    summary: 'Retorna dados gerais do questionário por evento',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna estatísticas de questionários do evento',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('questionarios')
  async getGeneralQuestionaryStatistic(
    @Query('eventoId', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<{
    respostasTotais: number;
    contagemIndividualQuestionarios: Array<Record<string, number>>;
  }> {
    return this.estatisticaService.obtemDadosGeraisQuestionarios(
      id,
      organizador.clienteId
    );
  }

  @ApiOperation({
    summary: 'Retorna dados individuais de um questionário',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna estatísticas de um dado questionário',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('questionarios/:id')
  async obtemDadosIndividuaisQuestionario(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<{
    numeroDeRespostas: number;
  }> {
    return this.estatisticaService.obtemDadosIndividuaisQuestionario(
      id,
      organizador.clienteId
    );
  }

  @ApiOperation({ summary: 'Retorna estatísticas gerais de um evento' })
  @ApiResponse({
    status: 200,
    description: 'Retorna um objeto com as estatísticas do evento',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('eventos/:id')
  async obtemEstatisticas(
    @Param('id', new ParseUUIDPipe()) eventoId: string,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.estatisticaService.getEstatisticasGeraisEvento(
      eventoId,
      organizador.clienteId
    );
  }

  @ApiOperation({ summary: 'Retorna estatísticas gerais de um evento' })
  @ApiResponse({
    status: 200,
    description: 'Retorna um objeto com as estatísticas do evento',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('eventos/:id/perguntas')
  async obtemEstatisticasPerguntas(
    @Param('id', new ParseUUIDPipe()) eventoId: string,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.estatisticaService.getEstatisticasPerguntas(
      eventoId,
      organizador.clienteId
    );
  }

  @ApiOperation({
    summary:
      'Retorna estatísticas relevantes acerca da atividade fornecida por ID.',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna um objeto com estatísticas relevantes acerca da atividade informada, com a contagem de cada reação, resumo dos comentários e todos os comentários com seus respectivos likes.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('atividades/:id')
  async obtemDadosAtividadePorId(
    @Param('id', new ParseUUIDPipe()) atividadeId: string,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.estatisticaService.obtemDadosAtividadePorId(
      atividadeId,
      organizador.clienteId
    );
  }
}
