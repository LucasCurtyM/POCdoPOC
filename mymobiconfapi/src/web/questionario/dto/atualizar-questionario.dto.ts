import { PartialType } from '@nestjs/swagger';
import { CriarQuestionarioDto } from './criar-questionario.dto';
import { PerguntaDto } from './preencher-questionario.dto';
import { IsArray, IsOptional, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AtualizarQuestionarioDto extends PartialType(
  CriarQuestionarioDto
) {
  @ApiProperty({
    type: [PerguntaDto],
    description: 'Lista de perguntas para o questionário',
    required: true,
  })
  @IsArray()
  perguntas: PerguntaDto[];

  @ApiProperty({
    example: 'e39cb9be-fb15-42ae-b69c-118348b16b04',
    description:
      'Id do questionário (Obrigatório se quiser atualizar um questionário)',
  })
  @IsUUID('4')
  @IsOptional()
  id: string;
}
