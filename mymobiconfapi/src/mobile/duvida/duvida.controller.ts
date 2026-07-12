import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
  Query,
  ParseUUIDPipe,
  HttpCode,
} from '@nestjs/common';
import { DuvidaService } from './duvida.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { GetUser } from 'src/core/decorators/user.decorator';
import { Duvida } from '../../core/entities/duvida/duvida.entity';
import { CriarDuvidaDto } from './dto/criar-duvida.dto';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { OrderEnum } from 'src/core/utils/paginacao.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { GetDuvidasQueryParamsDTO } from './dto/duvida-query-dto';
import { ParticipanteAuthGuard } from 'src/core/guards/participante-auth.guard';

@ApiTags('MOBILE - Duvida')
@Controller('duvida')
export class DuvidaController {
  constructor(private readonly duvidaService: DuvidaService) { }

  @ApiOperation({
    summary: 'Obtém todas as dúvidas do participante que solicitou a request',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna todas as dúvidas do participante',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get()
  async findAllDuvidasByParticipante(
    @Query() getDuvidasDTO: GetDuvidasQueryParamsDTO,
    @GetUser() participante: Participante
  ): Promise<IPaginatedResult<Duvida>> {
    return this.duvidaService.findAllDuvidasByParticipante(
      {
        order: getDuvidasDTO.order || OrderEnum.DESC,
        page: getDuvidasDTO.page || 1,
        limit: getDuvidasDTO.limit || 10,
        atividadeId: getDuvidasDTO.atividadeId,
      },
      participante.id
    );
  }

  @ApiOperation({
    summary:
      'Cadastra um dúvida do participante sobre o evento ou atividade no banco de dados',
  })
  @ApiResponse({
    status: 201,
    description: 'Dúvida criada com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Post()
  async createDuvida(
    @Body() criarDuvidaDto: CriarDuvidaDto,
    @GetUser() participante: Participante
  ): Promise<Duvida> {
    return this.duvidaService.createDuvida(criarDuvidaDto, participante.id);
  }

  @ApiOperation({
    summary:
      'Cadastra um registro duvida_relevancia para o usuário que deu um like em uma dúvida, ou deleta caso o registro já exista',
  })
  @ApiResponse({
    status: 200,
    description: 'Like registrado/removido com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @HttpCode(200)
  @Post(':id/like')
  async like(
    @Param('id', new ParseUUIDPipe()) idDuvida: string,
    @GetUser() participante: Participante
  ): Promise<string> {
    return this.duvidaService.like(idDuvida, participante.id);
  }

  @ApiOperation({
    summary: 'Rota para o participante remover uma dúvida que enviou',
  })
  @ApiResponse({
    status: 200,
    description: 'Dúvida removida com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Delete(':id')
  async removeDuvidaParticipante(
    @Param('id', new ParseUUIDPipe()) idDuvida: string,
    @GetUser() participante: Participante
  ): Promise<string> {
    return this.duvidaService.removeDuvidaParticipante(
      idDuvida,
      participante.id
    );
  }
}
