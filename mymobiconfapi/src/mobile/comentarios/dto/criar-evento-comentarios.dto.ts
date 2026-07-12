import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CriarEventoComentarioDto {
  @ApiProperty({
    example:
      'As palestras foram muito enriquecedoras, parabéns aos organizadores!',
    description: 'Comentário de um participante do evento',
  })
  @IsNotEmpty()
  @IsString()
  mensagem: string;
}
