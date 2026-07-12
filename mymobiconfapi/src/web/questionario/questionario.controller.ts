import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { QuestionarioService } from './questionario.service';
import { AtualizarQuestionarioDto } from './dto/atualizar-questionario.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { OrderEnum, PaginacaoDto } from 'src/core/utils/paginacao.dto';
import { IPaginatedResult } from '../../core/utils/paginacao.interfaces';
import { Roles } from 'src/core/decorators/roles.decorator';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { GetUser } from 'src/core/decorators/user.decorator';

@ApiTags('WEB - Questionários')
@Controller('questionarios')
export class QuestionarioController {
  constructor(private readonly questionarioService: QuestionarioService) {}

  @ApiOperation({
    summary: 'Obtém todos os questionários do evento',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna todos os questionários baseado no id do evento',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @ApiQuery({
    name: 'eventoId',
    required: true,
    type: String,
    description: 'ID do Evento',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Número da página (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Quantidade de itens por página (default: 10)',
  })
  @ApiQuery({
    name: 'order',
    required: false,
    enum: OrderEnum,
    description:
      'Ordem dos resultados (ASC para crescente, DESC para decrescente, default: DESC)',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Termo para buscar nome do questionario',
  })
  @Get()
  async encontrarQuestionariosEvento(
    @Query('eventoId', new ParseUUIDPipe()) eventoId: string,
    @Query() paginacaoDTO: PaginacaoDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<IPaginatedResult<Questionario>> {
    return this.questionarioService.encontrarQuestionariosEvento(
      eventoId,
      paginacaoDTO,
      organizador.clienteId
    );
  }

  @ApiOperation({
    summary: 'Obtém um questionário com suas perguntas e opções',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna o questionário para o respectivo id',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Get(':id')
  async encontrarQuestionarioPorId(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<Questionario> {
    return this.questionarioService.encontrarQuestionarioPorId(
      id,
      organizador.clienteId
    );
  }

  @ApiOperation({
    summary: 'Atualiza as informações de um questionário baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de confirmação de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Patch(':id')
  async atualizarQuestionario(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() atualizarQuestionarioDto: AtualizarQuestionarioDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.questionarioService.atualizarQuestionario(
      organizador,
      atualizarQuestionarioDto
    );
  }

  @ApiOperation({
    summary: 'Atualiza status de um questionário para inativo/ativo',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de confirmação de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Patch(':id/status')
  async atualizaStatusQuestionario(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.questionarioService.atualizaStatusQuestionario(id, organizador);
  }

  @ApiOperation({
    summary: 'Remove registro de questionário baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna mensagem de sucesso da operação realizada',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Delete(':id')
  async removerQuestionario(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.questionarioService.removerQuestionario(id, organizador);
  }
}
