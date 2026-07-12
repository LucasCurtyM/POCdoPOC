import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdatePasswordDTO {
  @ApiProperty({ example: 'devdevdev', description: 'Nova senha do participante' })
  @IsNotEmpty()
  @IsString()
  @MinLength(6)
  senha: string;

  @ApiProperty({ example: 'devdevdev', description: 'Token recebido por e-mail do participante' })
  @IsNotEmpty()
  @IsString()
  @MinLength(5)
  @MaxLength(5)
  token: string;
}
