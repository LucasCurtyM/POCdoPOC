import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional, IsUUID } from 'class-validator';

export class GerarRelatorioDto {
  @ApiProperty({
    description: 'IDs das perguntas abertas que devem ter resumo gerado',
    type: [String],
    required: false,
    example: [
      '550e8400-e29b-41d4-a716-446655440001',
      '550e8400-e29b-41d4-a716-446655440002',
    ],
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  perguntasParaResumo?: string[];
}
