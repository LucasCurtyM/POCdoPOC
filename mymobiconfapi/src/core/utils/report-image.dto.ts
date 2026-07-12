import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class DenunciarImagemDto {
  @ApiProperty({
    description: 'Mensagem opcional descrevendo o motivo da denúncia.',
    required: false,
    maxLength: 200,
    example: 'Esta foto contém conteúdo ofensivo.',
  })
  @IsString({ message: 'A mensagem da denúncia deve ser um texto.' })
  @IsOptional()
  @MaxLength(200, { message: 'A mensagem não pode exceder 200 caracteres.' })
  mensagem?: string;
}