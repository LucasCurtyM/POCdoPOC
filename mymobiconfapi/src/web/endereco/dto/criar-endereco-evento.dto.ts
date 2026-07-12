import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class CriarEnderecoEventoDto {
  @ApiProperty({
    example: 'Chácara 1',
    description: 'Nome dado ao endereço pelo organizador',
  })
  @IsNotEmpty()
  @IsString()
  nome: string;

  @ApiProperty({
    example: 'Rua José de Andrade',
    description: 'Rua do imóvel',
  })
  @IsNotEmpty()
  @IsString()
  logradouro: string;

  @ApiProperty({
    example: '118',
    description: 'Número do imóvel',
  })
  @IsNotEmpty()
  @IsString()
  numero: string;

  @ApiProperty({
    example: 'Canaã',
    description: 'Bairro do imóvel',
  })
  @IsNotEmpty()
  @IsString()
  bairro: string;

  @ApiProperty({
    example: 'Álvaro de Carvalho',
    description: 'Cidade do imóvel',
  })
  @IsNotEmpty()
  @IsString()
  cidade: string;

  @ApiProperty({
    example: 'São Paulo',
    description: 'Estado onde se encontra imóvel',
  })
  @IsNotEmpty()
  @IsString()
  estado: string;

  @ApiProperty({
    example: 'Brasil',
    description: 'País do imóvel',
  })
  @IsNotEmpty()
  @IsString()
  pais: string;

  @ApiProperty({
    example: '17410000',
    description: 'CEP da cidade do imóvel',
  })
  @IsNotEmpty()
  @IsString()
  cep: string;

  @ApiProperty({
    example: 'Casa A',
    description:
      'Complemento: descreve com exatidão a localização exata da sua residência',
  })
  @IsString()
  complemento: string;
}
