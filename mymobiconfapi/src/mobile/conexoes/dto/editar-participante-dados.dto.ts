import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class EditarParticipanteDadosDTO {
  @ApiProperty({
    example: 'Pedro de Alcantara',
    description: 'Nome do participante',
  })
  @IsString()
  @IsNotEmpty()
  nome: string;

  @ApiProperty({
    example: '31999398359',
    description: 'Número de celular do participante',
  })
  @IsString()
  @IsNotEmpty()
  telefone: string;

  @ApiProperty({
    example: 'Florestal',
    description: 'Cidade onde o participante reside',
  })
  @IsString()
  @IsNotEmpty()
  cidade: string;

  @ApiProperty({
    example: 'Pedro de Alcantara',
    description: 'Estado onde o participante reside',
  })
  @IsString()
  @IsNotEmpty()
  estado: string;

  @ApiProperty({
    example: 'ti_software',
    description:
      'Setor de atuação do participante (ex: Tecnologia da Informação & Software)',
  })
  @IsString()
  @IsNotEmpty()
  setor: string;


  @ApiProperty({
    example: 'pedrohso7',
    description:
      'Nome do perfil do usuário no LinkedIn (ex: linkedin.com/in/pedrohso7)',
  })
  @IsString()
  @IsOptional()
  linkedin: string;

  @ApiProperty({
    example: 'pedrohso7',
    description: 'Nome do perfil do usuário no Instagram (ex: @pedrohso7)',
  })
  @IsOptional()
  @IsString()
  instagram: string;

  @ApiProperty({
    example: '1234567890123456',
    description:
      'Nome do perfil do usuário no Lattes (ex: lattes.cnpq.br/1234567890123456)',
  })
  @IsOptional()
  @IsString()
  lattes: string;

  @ApiProperty({
    example: 'superior_completo',
    description: 'Formação do participante (ex: Ensino Superior Completo)',
  })
  @IsString()
  @IsNotEmpty()
  escolaridade: string;
}
