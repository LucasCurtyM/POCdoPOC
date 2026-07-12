import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
  Query,
  Delete,
} from '@nestjs/common';
import { OrganizadoresService } from './organizadores.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { Roles } from 'src/core/decorators/roles.decorator';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { GetUser } from 'src/core/decorators/user.decorator';
import { AtualizarOrganizadorDto } from './dto/atualizar-organizador.dto';
import { CriarOrganizadorDTO } from './dto/criar-organizador.dto';

import { GetOrganizadoresQueryParamsDTO } from './dto/organizadores-query-dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';

@ApiTags('WEB - Organizadores')
@Controller('organizadores')
export class OrganizadoresController {
  constructor(private readonly organizadoresService: OrganizadoresService) {}
  @ApiOperation({
    summary: 'Ativa ou desativa um organizador no banco de dados',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Patch(':id/status')
  async ativarOrganizador(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.organizadoresService.ativarOrganizador(id, organizador);
  }

  @ApiOperation({
    summary: 'Cadastra um organizador de um evento no banco de dados ',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Post()
  async cadastroOrganizador(
    @GetUser() organizador: ClienteOrganizadores,
    @Body() body: CriarOrganizadorDTO
  ) {
    return this.organizadoresService.cadastroOrganizador(organizador, body);
  }

  @ApiOperation({
    summary: 'Cadastra um organizador de um evento no banco de dados ',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get()
  async getOrganizadores(
    @Query() query: GetOrganizadoresQueryParamsDTO,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<IPaginatedResult<ClienteOrganizadores>> {
    return this.organizadoresService.getOrganizadores(
      organizador.clienteId,
      organizador.id,
      query
    );
  }

  @ApiOperation({
    summary: 'Atualiza um organizador no banco de dados ',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Patch(':id')
  async atualizarOrganizador(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores,
    @Body() body: AtualizarOrganizadorDto
  ) {
    return this.organizadoresService.lidaAtualizarOrganizador(
      id,
      organizador,
      body
    );
  }

  @ApiOperation({
    summary: 'Obtém todas as categorias de organizador disponíveis',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna registros de categoria de organizador disponíveis',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Get('roles')
  async getOrganizadorRoles() {
    return this.organizadoresService.getOrganizadorRoles();
  }

  @ApiOperation({
    summary: 'Deleta um organizador (soft delete)',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin)
  @Delete(':id')
  async deleteOrganizador(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    return this.organizadoresService.deleteOrganizador(id, organizador);
  }
}
