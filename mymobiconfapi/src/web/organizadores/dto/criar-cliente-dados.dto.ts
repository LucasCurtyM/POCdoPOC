import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class CriarClienteDadosDTO {
  @ApiProperty({
    example: 'Pedro Henrique',
    description: 'Nome do participante',
  })
  @IsNotEmpty()
  @IsString()
  nome: string;

  @ApiProperty({
    example: 'pedro.oliveira3@ufv.br',
    description: 'Email do cliente',
  })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({
    example: '31999398359',
    description: 'Email do participante',
  })
  @IsNotEmpty()
  @IsString()
  telefone: string;
}
