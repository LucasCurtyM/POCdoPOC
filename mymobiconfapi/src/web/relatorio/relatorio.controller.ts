import {
  Controller,
  Get,
  Param,
  UseGuards,
  ParseUUIDPipe,
  Header,
  StreamableFile,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { RelatorioService } from './relatorio.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { GetUser } from 'src/core/decorators/user.decorator';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { Roles } from 'src/core/decorators/roles.decorator';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';

@ApiTags('WEB - Relatórios')
@Controller('relatorios')
export class RelatorioController {
  constructor(private readonly relatorioService: RelatorioService) {}

  @ApiOperation({
    summary: 'Gera um relatório em PDF com os dados do questionário',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna o PDF com as estatísticas e respostas do questionário',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('/questionarios/:id/pdf')
  async gerarRelatorioPdf(
    @Param('id', new ParseUUIDPipe()) questionarioId: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<StreamableFile> {
    const pdfBuffer = await this.relatorioService.gerarPdfRelatorioQuestionario(
      questionarioId,
      organizador.clienteId
    );

    return new StreamableFile(pdfBuffer, {
      type: 'application/pdf',
      disposition: 'attachment; filename="relatorio.pdf"',
    });
  }

  @ApiOperation({
    summary: 'Gera um relatório em PDF com os dados do questionário',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna o PDF com as estatísticas e respostas do questionário',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('/questionarios/:id/csv')
  async tabelaDadosQuestionarioCSV(
    @Param('id', new ParseUUIDPipe()) questionarioId: string,
    @GetUser() organizador: ClienteOrganizadores,
    @Res() res: Response
  ) {
    await this.relatorioService.streamTabelaQuestionarioCSV(
      questionarioId,
      organizador,
      res
    );
  }

  @ApiOperation({
    summary:
      'Gera um relatório em PDF com os dados gerais do evento e das atividades',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna o PDF com as estatísticas do evento e atividades',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('/eventos/:id/geral/pdf')
  async gerarRelatorioEstatisticaEvento(
    @Param('id') eventoId: string,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    const clienteId = organizador.clienteId;

    const pdfBuffer =
      await this.relatorioService.gerarPdfRelatorioEstatisticaEvento(
        eventoId,
        clienteId
      );

    return new StreamableFile(pdfBuffer, {
      type: 'application/pdf',
      disposition: 'attachment; filename="relatorio-estatisticas-evento.pdf"',
    });
  }

  @ApiOperation({
    summary: 'Gera um relatório CSV com os dados das atividades do evento',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna o relatório CSV com os dados estatísticos para cada atividade do evento',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('/eventos/:id/atividades/csv')
  async streamEstatisticasAtividadesCSV(
    @Param('id') eventoId: string,
    @GetUser() organizador: ClienteOrganizadores,
    @Res() res: Response
  ) {
    return this.relatorioService.streamEstatisticasAtividadesCSV(
      eventoId,
      organizador,
      res
    );
  }

  @ApiOperation({
    summary: 'Gera um relatório CSV com os dados gerais do evento',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna o relatório CSV com os dados estatísticos gerais do evento',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('/eventos/:id/geral/csv')
  async streamEstatisticasGeraisEventoCSV(
    @Param('id') eventoId: string,
    @GetUser() organizador: ClienteOrganizadores,
    @Res() res: Response
  ) {
    return this.relatorioService.streamEstatisticasGeraisEventoCSV(
      eventoId,
      organizador,
      res
    );
  }

  @ApiOperation({
    summary:
      'Gera um relatório CSV com os dados de checkin dos participantes nas atividades',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna o relatório CSV com os dados de checkin dos participantes nas atividades',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('/eventos/:id/checkins/csv')
  async streamCheckinsParticipantesCSV(
    @Param('id') eventoId: string,
    @GetUser() organizador: ClienteOrganizadores,
    @Res() res: Response
  ) {
    return this.relatorioService.streamCheckinsRealizadosCSV(
      eventoId,
      organizador,
      res
    );
  }

  @ApiOperation({
    summary:
      'Gera um relatório CSV com os dados de checkin dos participantes nos estandes',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna o relatório CSV com os dados de checkin dos participantes nos estandes',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('/eventos/:id/estandes/checkins/csv')
  async streamCheckinsEstandesCSV(
    @Param('id') eventoId: string,
    @GetUser() organizador: ClienteOrganizadores,
    @Res() res: Response
  ) {
    return this.relatorioService.streamCheckinsEstandesCSV(
      eventoId,
      organizador,
      res
    );
  }

  @ApiOperation({
    summary:
      'Gera um relatório em PDF com o ranking de estandes mais visitados',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna o PDF com o ranking e pódio de estandes mais visitados',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('/eventos/:id/estandes/ranking/pdf')
  async gerarPdfRankingEstandes(
    @Param('id') eventoId: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<StreamableFile> {
    const pdfBuffer = await this.relatorioService.gerarPdfRankingEstandes(
      eventoId,
      organizador.clienteId
    );

    return new StreamableFile(pdfBuffer, {
      type: 'application/pdf',
      disposition: 'attachment; filename="ranking-estandes.pdf"',
    });
  }

  @ApiOperation({
    summary: 'Gera um relatório em PDF com os comentários do feed do evento',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna o PDF com os comentários do evento agrupados por dia',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('/eventos/:id/comentarios/pdf')
  async gerarRelatorioComentariosEvento(
    @Param('id') eventoId: string,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    const clienteId = organizador.clienteId;

    const pdfBuffer = await this.relatorioService.gerarPdfRelatorioComentarios(
      eventoId,
      clienteId
    );

    return new StreamableFile(pdfBuffer, {
      type: 'application/pdf',
      disposition: 'attachment; filename="relatorio-comentarios-evento.pdf"',
    });
  }
  @ApiOperation({
    summary:
      'Gera um relatório CSV com os comentários do evento (dias como colunas)',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna o relatório CSV com os comentários pivotados por dia.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('/eventos/:id/comentarios/csv')
  async streamComentariosPivotCSV(
    @Param('id') eventoId: string,
    @GetUser() organizador: ClienteOrganizadores,
    @Res() res: Response
  ) {
    return this.relatorioService.streamComentariosPivotCSV(
      eventoId,
      organizador,
      res
    );
  }
}
