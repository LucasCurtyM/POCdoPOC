import {
  IsString,
  IsEmail,
  IsNotEmpty,
  IsInt,
  Min,
  Matches,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SolicitacaoOrcamentoDto {
  @ApiProperty({ example: 'João da Silva' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-zA-ZÀ-ÿ0-9\s.,!?'()-]+$/, {
    message: 'Nome contém caracteres não permitidos',
  })
  nome: string;

  @ApiProperty({ example: '(11) 99999-9999' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[0-9\s()+.-]+$/, {
    message: 'Telefone contém caracteres não permitidos',
  })
  telefone: string;

  @ApiProperty({ example: 'joao@exemplo.com.br' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'Grande Tech Summit 2026' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-zA-ZÀ-ÿ0-9\s.,!?'()-]+$/, {
    message: 'Nome do evento contém caracteres não permitidos',
  })
  nomeEvento: string;

  @ApiProperty({ example: '15/10/2026' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-zA-ZÀ-ÿ0-9\s.,!?'()-\/]+$/, {
    message: 'Data de início contém caracteres não permitidos',
  })
  dataInicio: string;

  @ApiProperty({ example: 'Centro de Convenções de São Paulo' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-zA-ZÀ-ÿ0-9\s.,!?'()-]+$/, {
    message: 'Local contém caracteres não permitidos',
  })
  local: string;

  @ApiProperty({ example: 500 })
  @IsInt()
  @Min(1, { message: 'O número de participantes deve ser pelo menos 1' })
  numeroParticipantes: number;
}
