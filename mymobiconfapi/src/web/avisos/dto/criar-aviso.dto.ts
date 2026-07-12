import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsUUID,
} from 'class-validator';

export class CriarAvisoDto {
  @ApiProperty({
    example: 'Atenção: O horário do evento foi alterado!',
    description: 'Mensagem de aviso sobre o evento que será exibida para o usuário',
  })
  @IsNotEmpty()
  @IsString()
  mensagem: string;

  @ApiProperty({
    example: '1d581964-946d-416e-b5fd-2e09f85fb83d',
    description: 'Id do evento',
  })
  @IsNotEmpty()
  @IsUUID()
  eventoId: string;
}
