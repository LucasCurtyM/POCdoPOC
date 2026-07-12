import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, ValidateNested} from 'class-validator';
import { Type } from 'class-transformer';

export class EnviarRespostaDto {
  @ApiProperty({
    example: '1d581964-946d-416e-b5fd-2e09f85fb83d',
    description: 'ID da pergunta respondida',
  })
  @IsNotEmpty()
  @IsString()
  perguntaId: string;

  @ApiProperty({
    example: 'Minha cor favorita é azul.',
    description: 'Resposta para perguntas abertas',
    required: false,
  })
  @IsOptional()
  @IsString()
  resposta?: string;

  @ApiProperty({
    example: '2d581964-946d-416e-b5fd-2e09f85fb83d',
    description: 'ID da opção escolhida para perguntas fechadas',
    required: false,
  })
  @IsOptional()
  @IsString()
  opcaoEscolhidaId?: string;
}

export class EnviarRespostaRequestDto {
  @ApiProperty({
    type: [EnviarRespostaDto],
    description: 'Lista de respostas para o questionário',
  })
  @ValidateNested({ each: true })
  @Type(() => EnviarRespostaDto)
  respostas: EnviarRespostaDto[];
}
