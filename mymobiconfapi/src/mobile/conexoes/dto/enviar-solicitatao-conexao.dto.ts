import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class EnviarSolicitacaoConexaoDTO {
  @ApiProperty({
    example: 'pholiveira1998@hotmail.com',
    description: 'e-mail do participante que deseja conectar-se',
  })
  @IsString()
  @IsNotEmpty()
  email: string;
}
