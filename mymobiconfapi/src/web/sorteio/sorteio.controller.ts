import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { SorteioService } from './sorteio.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { Roles } from 'src/core/decorators/roles.decorator';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { GetUser } from 'src/core/decorators/user.decorator';
import { EncerrarSorteioDto } from './dto/encerrar-sorteio.dto';

@ApiTags('WEB - Sorteios')
@Controller('sorteios')
export class SorteioController {
  constructor(private readonly sorteioService: SorteioService) {}

  @ApiOperation({
    summary: 'Obtém dados para a tela de detalhes do sorteio da gamificação',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna dodos da tela de sorteio da web para uma gamificação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Get(':id')
  async obtemDadosSorteio(
    @Param('id', new ParseUUIDPipe()) gamificacaoId: string,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.sorteioService.obtemDadosSorteio(
      gamificacaoId,
      organizador.clienteId
    );
  }

  @ApiOperation({
    summary: 'Encerra o sorteio de uma gamificação',
  })
  @ApiResponse({
    status: 201,
    description: 'Retorna mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Post(':id/encerramento')
  async encerrarSorteio(
    @Param('id', new ParseUUIDPipe()) gamificacaoId: string,
    @GetUser() organizador: ClienteOrganizadores,
    @Body() sorteioDto: EncerrarSorteioDto
  ) {
    return this.sorteioService.encerrarSorteio(
      sorteioDto,
      gamificacaoId,
      organizador
    );
  }
}
