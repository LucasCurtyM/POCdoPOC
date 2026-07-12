import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { TagService } from './tag.service';
import { GetUser } from 'src/core/decorators/user.decorator';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { CriarTagDto } from './dto/criar-tag.dto';
import { AtualizarTagDto } from './dto/atualizar-tag.dto';
import { ClienteOrganizadores } from '../../core/entities/cliente/cliente-organizadores.entity';
import { Tag } from '../../core/entities/tag/tag.entity';
import { Roles } from 'src/core/decorators/roles.decorator';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';

@ApiTags('WEB - Tags')
@Controller('tags')
export class TagController {
  constructor(private readonly tagService: TagService) {}

  @ApiOperation({ summary: 'Cria uma tag em um evento' })
  @ApiResponse({
    status: 201,
    description: 'Retorna uma mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Post()
  async createTag(
    @Body() createAtividadeTag: CriarTagDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.tagService.createTag(createAtividadeTag, organizador);
  }

  @ApiOperation({ summary: 'Obtém todas as tags de um evento' })
  @ApiResponse({
    status: 201,
    description: 'Retorna todas as tags de um evento',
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
  @Get()
  async getAllByEvento(
    @Query('eventoId', new ParseUUIDPipe()) eventoId: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<Tag[]> {
    return this.tagService.getAllByEvento(eventoId, organizador);
  }

  @ApiOperation({ summary: 'Edita uma tag de um evento' })
  @ApiResponse({
    status: 201,
    description: 'Retorna uma mensagem de sucesso da operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Patch(':id')
  async updadeTag(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateAtividadeTag: AtualizarTagDto,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.tagService.updateTag(id, updateAtividadeTag, organizador);
  }

  @ApiOperation({ summary: 'Obtém a tag de um evento' })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma tag para um dado id',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Get(':id')
  async getTag(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<Tag> {
    return this.tagService.getSingleTag(id, organizador.clienteId);
  }

  @ApiOperation({
    summary: 'Exclui o registro de uma atividade_tag baseado no id',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna uma mensagem de sucesso de operação',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Roles(OrganizadorRolesEnum.Admin, OrganizadorRolesEnum.Organizador)
  @Delete(':id')
  async removeTag(
    @Param('id', new ParseUUIDPipe()) id: string,
    @GetUser() organizador: ClienteOrganizadores
  ): Promise<string> {
    return this.tagService.removeTag(id, organizador);
  }
}
