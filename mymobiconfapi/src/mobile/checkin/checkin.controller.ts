import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpCode,
} from '@nestjs/common';
import { CheckinService } from './checkin.service';
import {
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { GetUser } from 'src/core/decorators/user.decorator';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { ConfirmarPresencaAtividadeDto } from './dto/confirmar-presenca-atividade.dto';
import { ConfirmarPresencaEstandeDto } from './dto/confirmar-presenca-estande.dto';
import { CheckinAuthGuard } from './guards/checkin-auth.guard';

@ApiTags('MOBILE - Checkin')
@Controller('checkin')
export class CheckinController {
  constructor(private readonly checkinService: CheckinService) { }

  @ApiOperation({
    summary: 'Confirma a presença em uma atividade usando o QR Code',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Presença confirmada com sucesso.',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        atividadeId: { type: 'string' }
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'QR Code não encontrado ou Atividade não encontrada.',
  })
  @ApiResponse({
    status: 400,
    description: 'Confirmação fora do período da atividade.',
  })
  @UseGuards(CheckinAuthGuard)
  @HttpCode(200)
  @Post()
  async confirmarPresenca(
    @Body() confirmarPresencaDto: ConfirmarPresencaAtividadeDto,
    @GetUser() participante: Participante
  ): Promise<{ message: string; atividadeId: string }> {
    return this.checkinService.confirmarPresencaQrCode(
      confirmarPresencaDto,
      participante
    );
  }

  @ApiOperation({
    summary: 'Confirma a visita em um estande usando o QR Code',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Check-in no estande realizado com sucesso.',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        estandeId: { type: 'string' }
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'QR Code não encontrado.',
  })
  @ApiResponse({
    status: 400,
    description: 'Estande fora do horário de funcionamento ou visita já registrada.',
  })
  @UseGuards(CheckinAuthGuard)
  @HttpCode(200)
  @Post('estande')
  async confirmarPresencaEstande(
    @Body() confirmarPresencaDto: ConfirmarPresencaEstandeDto,
    @GetUser() participante: Participante
  ): Promise<{ message: string; estandeId: string }> {
    return this.checkinService.confirmarPresencaEstandeQrCode(
      confirmarPresencaDto,
      participante
    );
  }
}
