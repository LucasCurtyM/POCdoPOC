import {
  Controller,
  Post,
  Delete,
  UseGuards,
  Body,
  Patch,
  Get,
  UseInterceptors,
  UploadedFile,
  Param,
} from '@nestjs/common';
import { ParticipanteService } from './participante.service';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ParticipanteAuthGuard } from 'src/core/guards/participante-auth.guard';
import { GetUser } from 'src/core/decorators/user.decorator';
import { Participante } from '../../core/entities/participante/participante.entity';
import { EditarParticipanteDadosDTO } from '../conexoes/dto/editar-participante-dados.dto';
import { ParticipanteAvatarInterceptor } from 'src/core/interceptors/imagem.interceptor';
import { CompletarPerfilDTO } from '../conexoes/dto/completar-perfil.dto';
import { SalvarTokenFCM } from './dto/salvar-token-fcm.dto';
import { FindStatesDTO } from './dto/find-states.dto';
import { FindCitiesDTO } from './dto/find-cities.dto';

@ApiTags('MOBILE - Participante')
@Controller('participante')
export class ParticipanteController {
  constructor(private readonly participanteService: ParticipanteService) {}

  @ApiOperation({
    summary: 'Atualiza os dados do participante',
  })
  @ApiResponse({
    status: 200,
    description: 'Perfil atualizado com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Patch('/profile')
  async editarPerfil(
    @GetUser() participante: Participante,
    @Body() body: EditarParticipanteDadosDTO
  ): Promise<string> {
    return this.participanteService.atualizarPerfilParticipante(
      body,
      participante
    );
  }

  @ApiOperation({
    summary: 'Completa os dados do participante (inclui país)',
  })
  @ApiResponse({
    status: 200,
    description: 'Perfil completo atualizado com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Patch('/profile/completo')
  async completarPerfil(
    @GetUser() participante: Participante,
    @Body() body: CompletarPerfilDTO
  ): Promise<string> {
    return this.participanteService.completarPerfilParticipante(
      body,
      participante
    );
  }

  @ApiOperation({
    summary: 'Obtem os dados do perfil do participante',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna os dados do participante para a tela de perfil',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get('/profile')
  async obtemPerfil(
    @GetUser() participante: Participante
  ): Promise<Participante> {
    return this.participanteService.obtemPerfilParticipante(participante);
  }

  @ApiOperation({
    summary: 'Adiciona avatar ao perfil do participante.',
  })
  @ApiResponse({
    status: 201,
    description: 'Avatar adicionado com sucesso.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Post('/avatar')
  @UseInterceptors(ParticipanteAvatarInterceptor)
  async adicionarAvatar(
    @UploadedFile() arquivo: Express.Multer.File,
    @GetUser() participante: Participante
  ) {
    return this.participanteService.adicionarAvatar(participante, arquivo);
  }

  @ApiOperation({
    summary: 'Remove avatar do perfil do participante.',
  })
  @ApiResponse({
    status: 200,
    description: 'Avatar removido com sucesso.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Delete('/avatar')
  async removeAvatar(@GetUser() participante: Participante) {
    return this.participanteService.removeAvatar(participante);
  }

  @ApiOperation({
    summary: 'Salva o token para notificações remotas',
  })
  @ApiResponse({
    status: 201,
    description: 'Token salvo com sucesso.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Post('/registrar-fcm-token')
  async saveFCMToken(
    @GetUser() participante: Participante,
    @Body() salvarTokenFCM: SalvarTokenFCM
  ): Promise<string> {
    return this.participanteService.saveFCMToken(participante, salvarTokenFCM);
  }

  @ApiOperation({
    summary: 'Busca os estados baseados no código do país',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de estados encontrada com sucesso.',
    type: [FindStatesDTO],
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get('estados/:countryCode')
  async buscarEstados(@Param('countryCode') countryCode: string) {
    return this.participanteService.buscarEstadosPorPais(countryCode);
  }

  @ApiOperation({
    summary: 'Busca as cidades baseadas no estado e país',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de cidades encontrada com sucesso.',
    type: [FindCitiesDTO],
  })
  @ApiBearerAuth('access-token')
  @UseGuards(ParticipanteAuthGuard)
  @Get('cidades/:countryCode/:stateCode')
  async buscarCidades(
    @Param('countryCode') countryCode: string,
    @Param('stateCode') stateCode: string
  ) {
    return this.participanteService.buscarCidadesPorEstado(
      countryCode,
      stateCode
    );
  }
}
