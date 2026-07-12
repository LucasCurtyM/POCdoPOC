import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { BulkActivitiesService } from './bulk-activities.service';
import { CreateBulkActivitiesDto } from '../../atividade/dto/create-bulk-activities.dto';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiBody,
  ApiResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import { CriarAtividadeDto } from '../../atividade/dto/criar-atividade.dto';

import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { GetUser } from 'src/core/decorators/user.decorator';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';

@ApiTags('WEB - Bulk Activities')
@Controller('save')
export class BulkActivitiesController {
  constructor(private readonly bulkActivitiesService: BulkActivitiesService) {}

  @ApiOperation({
    summary: 'Cria múltiplas atividades em lote',
    description:
      'Recebe um array de atividades (geralmente após a revisão humana da extração da IA) e as cria no banco de dados.',
  })
  @ApiBearerAuth('access-token')
  @ApiBody({
    description: 'Array de objetos de atividade para criação.',
    schema: {
      type: 'object',
      properties: {
        activities: {
          type: 'array',
          items: { $ref: getSchemaPath(CriarAtividadeDto) },
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Relatório de atividades criadas com sucesso.',
  })
  @ApiResponse({
    status: 400,
    description:
      'Erro de validação ou falha na criação de uma ou mais atividades.',
  })
  @ApiResponse({ status: 401, description: 'Não autorizado.' })
  @UseGuards(OrganizadorAuthGuard)
  @Post('bulk')
  async createBulk(
    @Body() createBulkDto: CreateBulkActivitiesDto,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.bulkActivitiesService.createBulk(
      createBulkDto.activities,
      organizador
    );
  }
}
