import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsUUID,
  IsBoolean,
  IsOptional,
  IsArray,
} from 'class-validator';

export class CriarQuestionarioDto {
  @ApiProperty({
    example: 'Questionário Principal',
    description: 'Nome do questionário',
  })
  @IsNotEmpty()
  @IsString()
  nome: string;

  @ApiProperty({
    example: 'Questionário sobre a ativade 2',
    description: 'Descrição do questionário',
  })
  @IsOptional()
  @IsString()
  descricao: string;

  @ApiProperty({
    example: true,
    description: 'Define se um questionário está ativo ou não',
  })
  @IsNotEmpty()
  @IsBoolean()
  ativo: boolean;

  @ApiProperty({
    example: 'e39cb9be-fb15-42ae-b69c-118348b16b04',
    description: 'Id do evento ao qual o questionário se refere',
  })
  @IsNotEmpty()
  @IsUUID()
  eventoId: string;

  @ApiProperty({
    example: 'e39cb9be-fb15-42ae-b69c-118348b16b04',
    description: 'Id da atividade ao qual o questionário se refere',
  })
  @IsUUID()
  @IsOptional()
  atividadeId: string;

  @ApiProperty({
    example:
      '[e39cb9be-fb15-42ae-b69c-118348b16b04, "e39cb9be-fb15-42ae-b69c-118348b16b04"]',
    description: 'Id da tag ao qual o questionário está relacionado',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  tagIds: string[];
}
