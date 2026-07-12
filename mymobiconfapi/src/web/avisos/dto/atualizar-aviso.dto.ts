import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class UpdateAvisoDto {
  @ApiProperty({
    example: 'Atenção: O evento começa em 5 minutos',
    description:
      'Nova mensagem de aviso sobre o evento que será exibida para o usuário',
  })
  @IsNotEmpty()
  @IsString()
  mensagem: string;
}
