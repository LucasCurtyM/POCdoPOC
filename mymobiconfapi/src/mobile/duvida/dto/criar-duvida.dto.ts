import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CriarDuvidaDto {
  @ApiProperty({
    example:
      'Boa tarde, onde serão disponibilizados os formulários a serem preenchidos?',
    description: 'Dúvida de um participante do evento ou atividade',
  })
  @IsNotEmpty()
  @IsString()
  duvida: string;

  @ApiProperty({
    example: 'e39cb9be-fb15-42ae-b69c-118348b16b04',
    description: 'Id da atividade ao qual a dúvida se refere',
  })
  @IsUUID()
  atividadeId: string;
}
