import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CadastroClienteDTO {
  @ApiProperty({
    example: 'Altamiro Belezia',
    description: 'Nome do cliente',
  })
  @IsNotEmpty()
  @IsString()
  nome: string;

  @ApiProperty({
    example: 'altamiro.belezia@gmail.com',
    description: 'Email do cliente',
  })
  @IsNotEmpty()
  @IsString()
  @IsEmail()
  email: string;

  @ApiProperty({
    example: '31999398359',
    description: 'Telefone de contato do cliente',
  })
  @IsNotEmpty()
  @IsString()
  telefone: string;

  @ApiProperty({
    example: 'Altamiro Belezia',
    description: 'Nome do organizador',
  })
  @IsString()
  @IsNotEmpty()
  nomeOrganizador: string;

  @ApiProperty({
    example: 'altamiro.belezia@gmail.com',
    description: 'Email do organizador',
  })
  @IsNotEmpty()
  @IsString()
  @IsEmail()
  emailOrganizador: string;

  @ApiProperty({ example: 'devdevdev', description: 'Senha do organizador' })
  @IsNotEmpty()
  @IsString()
  @MinLength(6)
  senhaOrganizador: string;
}
