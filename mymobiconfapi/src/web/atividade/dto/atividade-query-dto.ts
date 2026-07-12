import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { PaginacaoDto } from 'src/core/utils/paginacao.dto';

const transformToArray = ({
  value,
}: {
  value: string | string[];
}): string[] => {
  if (typeof value === 'string') {
    return value.split(',').map((item) => item.trim());
  }
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim());
  }
  return [];
};

export class GetAtividadeQueryParamsDTO extends PaginacaoDto {
  @ApiProperty({
    description: 'ID do Evento para filtrar as atividades',
    required: true,
    type: String,
    format: 'uuid',
  })
  @IsUUID()
  eventoId: string;

  @ApiProperty({
    description:
      'Filtra por um ou mais dias. Formato: YYYY-MM-DD. Pode ser separado por vírgula.',
    required: false,
    type: String,
    example: '2025-08-23,2025-08-24',
  })
  @IsOptional()
  @Transform(transformToArray)
  @IsArray()
  @IsDateString(
    {},
    {
      each: true,
      message: 'Cada dia deve estar no formato YYYY-MM-DD.',
    }
  )
  dias?: string[];

  @ApiProperty({
    description: 'Filtra por uma ou mais tags. Pode ser separado por vírgula.',
    required: false,
    type: String,
    example: 'tecnologia,inovacao',
  })
  @IsOptional()
  @Transform(transformToArray)
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}
