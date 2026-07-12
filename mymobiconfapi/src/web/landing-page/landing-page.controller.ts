import {
  Controller,
  Get,
  Post,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { LandingPageService } from './landing-page.service';
import { SolicitacaoOrcamentoDto } from './dto/solicitacao-orcamento.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('Landing Page')
@Controller('landing-page')
export class LandingPageController {
  constructor(private readonly landingPageService: LandingPageService) {}

  @Get()
  @ApiOperation({ summary: 'Obter imagens de eventos para a Landing Page' })
  getImageEventoLandingPage() {
    return this.landingPageService.getImageEventoLandingPage();
  }

  @Post('orcamento')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Solicitar um orçamento e enviar e-mail' })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de sucesso no envio do e-mail',
  })
  async solicitarOrcamento(@Body() dto: SolicitacaoOrcamentoDto) {
    return await this.landingPageService.solicitarOrcamento(dto);
  }
}
