import { Body, Controller, Post, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NotificacaoSuporteDto } from './dto/notificacao-suporte.dto';
import { SuporteService } from './suporte.service';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';

@ApiTags('Suporte')
@ApiBearerAuth('access-token')
@UseGuards(OrganizadorAuthGuard)
@Controller('suporte')
export class SuporteController {
  constructor(
    private readonly suporteService: SuporteService,
  ) {}

  @Post('contato')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Envia uma mensagem de contato para o suporte corporativo' })
  @ApiResponse({ status: 200, description: 'E-mail enviado com sucesso' })
  @ApiResponse({ status: 400, description: 'Dados de entrada inválidos' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  async enviarContato(@Body() dto: NotificacaoSuporteDto) {
    return await this.suporteService.enviarNotificacaoSuporte(dto);
  }
}