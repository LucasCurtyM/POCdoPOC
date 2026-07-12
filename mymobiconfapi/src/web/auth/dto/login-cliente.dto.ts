import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginClienteDTO {
  @ApiProperty({
    example: 'cliente@gmail.com',
    description: 'Email do cliente',
  })
  @IsNotEmpty()
  @IsEmail()
  emailCliente: string;

  @ApiProperty({
    example: 'altamiro.belezia@gmail.com',
    description: 'Email do organizador',
  })
  @IsNotEmpty()
  @IsEmail()
  emailOrganizador: string;

  @ApiProperty({ example: 'devdevdev', description: 'Senha do organizador' })
  @IsNotEmpty()
  @IsString()
  @MinLength(6)
  senha: string;
}
