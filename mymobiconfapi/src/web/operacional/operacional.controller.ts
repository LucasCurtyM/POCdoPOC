import {
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { OperacionalService } from './operacional.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { Roles } from 'src/core/decorators/roles.decorator';
import { CumprirMissoesParticipanteDTO } from './dto/cumprir-missoes-dia.dto';
import { AtribuiMissoesParticipanteDTO } from './dto/atribui-missoes-participante.dto';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';

@ApiTags('WEB - Operacional')
@Controller('operacional')
export class OperacionalController {
  constructor(private readonly operacionalService: OperacionalService) {}

  //Cumpre missões do DIA ATUAL para o participante
  @ApiOperation({
    summary: 'Cumpre todas as missões do dia para o participante ',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @Post('/missoes/dia/conclusao')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  async cumprirMissoesParticipante(
    @Body() cumprirMissoesDiaDTO: CumprirMissoesParticipanteDTO
  ) {
    return this.operacionalService.cumprirMissoesParticipante(
      cumprirMissoesDiaDTO
    );
  }

  //Atribui missões para participantes inscritos no evento que ainda não receberam
  @ApiOperation({
    summary:
      'Atribui as missões para os participante já inscritos no evento e que não receberam a missão',
  })
  @ApiResponse({
    status: 201,
    description: 'Retorna mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @Post('/missoes/atribuicao')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  async atribuiMissoesParticipante(
    @Body() atribuirmissoesDTO: AtribuiMissoesParticipanteDTO
  ) {
    return this.operacionalService.atribuiMissoesParticipante(
      atribuirmissoesDTO
    );
  }

  //Cumpre TODAS as missões do participante
  @ApiOperation({
    summary:
      'Faz a conclusão manual das missões do participante baseada no e-mail',
  })
  @ApiResponse({
    status: 201,
    description: 'Retorna mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @Post('/missoes/conclusao-geral')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  async cumprirTodasMissoesParticipante(
    @Body() cumprirMissoesDiaDTO: CumprirMissoesParticipanteDTO
  ) {
    return this.operacionalService.cumprirTodasMissoesParticipante(
      cumprirMissoesDiaDTO
    );
  }

  @ApiOperation({
    summary: 'Realiza checkin manual',
  })
  @ApiResponse({
    status: 201,
    description: 'Retorna mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @Post('/checkin')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  async checkinManual(
    @Body()
    checkinManual: {
      atividadeId: string;
      participanteEmail: string;
      needRefreshMission: boolean;
    }
  ) {
    return this.operacionalService.checkinManual(checkinManual);
  }

  @ApiOperation({
    summary:
      'Atualiza as configurações de todas as atividades do evento (checkin e pergunstas)',
  })
  @ApiResponse({
    status: 201,
    description: 'Retorna mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @Patch('/eventos/:id/atividades/configuracoes')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  async atualizaConfiguracoes(
    @Param('id') eventoId: string,
    @Body() atualizaConfiguracoes: { checkin: boolean; perguntar: boolean }
  ) {
    return this.operacionalService.atualizaConfiguracoes(
      eventoId,
      atualizaConfiguracoes
    );
  }
}
