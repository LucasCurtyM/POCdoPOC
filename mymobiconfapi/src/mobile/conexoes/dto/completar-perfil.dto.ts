import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { EditarParticipanteDadosDTO } from './editar-participante-dados.dto';

export class CompletarPerfilDTO extends EditarParticipanteDadosDTO {
  @ApiProperty({
    example: 'Brasil',
    description: 'País de origem do participante',
  })
  @IsString()
  @IsNotEmpty()
  pais: string;

  @ApiProperty({
    example: 'https://meu-curriculo.com/perfil',
    description: 'Link para o currículo do participante',
  })
  @IsString()
  @IsOptional()
  linkCurriculo: string;
}
