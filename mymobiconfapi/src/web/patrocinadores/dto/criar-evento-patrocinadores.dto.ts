import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CriarEventoPatrocinadoresDto {
  @ApiProperty({
    example: 'IBM',
    description: 'Nome do patrocinador',
  })
  @IsNotEmpty()
  @IsString()
  nome: string;

  @ApiProperty({
    example: 'https://www.patrocinador.com/br-pt',
    description: 'URL do site do patrocinador',
  })
  @IsOptional()
  @IsString()
  url: string;

  @ApiProperty({
    example: '5',
    description: 'Indica qual a prioridade do patrocinador no evento',
  })
  @IsNotEmpty()
  @IsNumber()
  prioridade: number;

  @ApiProperty({
    example: 'fad398cc-58ea-4216-bd5e-155d5cd5a247',
    description: 'Id do evento que está sendo patrocinado',
  })
  @IsNotEmpty()
  @IsUUID()
  eventoId: string;
}
