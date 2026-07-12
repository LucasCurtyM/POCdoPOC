import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsInt, IsOptional, IsBoolean, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateImagemDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  eventoId: string;

  @ApiProperty({ format: 'uuid', required: false })
  @IsOptional()
  @IsUUID()
  atividadeId?: string;

  @ApiProperty()
  @IsInt()
  tamanhoOriginal: number;

  @ApiProperty()
  @IsInt()
  tamanhoConvertido: number;

  @ApiProperty({ 
    description: 'Se a imagem pode ser compartilhada por outros',
    default: false,
    required: false 
  })
  @IsString()
  @IsOptional()
  compartilhavel: string;
}
