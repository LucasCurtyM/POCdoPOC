import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class CriarTagDto {
  @ApiProperty({
    example: 'Palestra',
    description: 'Nome dado à Tag',
  })
  @IsNotEmpty()
  @IsString()
  nome: string;

  @ApiProperty({
    example: 'PA',
    description: 'Sigla da Tag',
  })
  @IsNotEmpty()
  @IsString()
  descricao: string;

  @ApiProperty({
    example: '#27F59F',
    description: 'Cor que será exibida no app para a tag',
  })
  @IsOptional()
  @IsString()
  cor: string;

  @ApiProperty({
    example: '1c950519-e967-4bf0-b9d0-8fedd90ee251',
    description: 'ID do evento onde a tag foi criada',
  })
  @IsNotEmpty()
  @IsUUID()
  eventoId: string;
}
