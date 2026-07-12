import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class AtribuiMissoesParticipanteDTO {
  @ApiProperty({
    example: '2ab6cd4d-2089-499d-b4a1-948056c98371',
    description: 'Id do evento que onde as missões serão atribuidas',
  })
  @IsNotEmpty()
  @IsString()
  eventoId: string;
}
