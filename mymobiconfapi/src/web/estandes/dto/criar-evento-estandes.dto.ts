import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CriarEventoEstandesDto {
  @ApiProperty({
    example: 'Estande da MyMobiConf',
    description: 'Nome do estande',
  })
  @IsNotEmpty()
  @IsString()
  nome: string;

  @ApiPropertyOptional({
    example: 'Venha conhecer as soluções de tecnologia de eventos.',
    description: 'Descrição do estande',
  })
  @IsOptional()
  @IsString()
  descricao?: string;

  @ApiProperty({
    example: 'e0e0ab54-2b99-4672-9b2f-376be869baf4',
    description: 'ID do Evento a que este estande pertence',
  })
  @IsNotEmpty()
  @IsUUID()
  eventoId: string;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'ID do lugar (sala/pavilhão) onde o estande está localizado',
  })
  @IsNotEmpty()
  @IsUUID()
  lugarId: string;

  @ApiProperty({
    example: 'https://mymobiconf.ufv.br',
    description: 'Site oficial do expositor/estande',
  })
  @IsNotEmpty()
  @IsString()
  site: string;

  @ApiProperty({
    description: 'Datas em que o estande ocorrerá (formato YYYY-MM-DD)',
    example: ['2024-03-01', '2024-03-02'],
    type: [String],
  })
  @IsNotEmpty()
  @IsArray()
  @IsString({ each: true })
  datas: string[];
}
