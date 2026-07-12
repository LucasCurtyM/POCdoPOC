import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class OpcaoDto {
  @ApiProperty({
    description: 'ID da opção (presente apenas para opções existentes)',
    example: 'd3b07384-d9a5-4b68-a92f-1b0328ed9bf3',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty({
    example: 'Opção 1',
    description: 'Texto da opção',
  })
  @IsNotEmpty()
  @IsString()
  texto: string;
}
export class PerguntaDto {
  @ApiProperty({
    example: 'Qual é a sua cor favorita?',
    description: 'Texto da pergunta',
  })
  @IsNotEmpty()
  @IsString()
  pergunta: string;

  @ApiProperty({
    example: false,
    description: 'Flag que indica se a pergunta é aberta ou não',
  })
  @IsBoolean()
  aberta: boolean;

  @ApiProperty({
    example: '1',
    description: 'ID do tipo da pergunta',
    required: false,
  })
  @IsOptional()
  @IsString()
  tipoPerguntaId?: string;

  @ApiProperty({
    type: [OpcaoDto],
    description: 'Opções para perguntas de múltipla escolha',
    required: false,
  })
  @IsOptional()
  @IsArray()
  opcoes?: OpcaoDto[];
}

// DTO principal para preencher o questionário
export class PreencherQuestionarioDto {
  @ApiProperty({
    type: [PerguntaDto],
    description: 'Lista de perguntas para o questionário',
  })
  @IsArray()
  perguntas: PerguntaDto[];
}
