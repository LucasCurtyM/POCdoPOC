import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsString,
  IsUUID,
  IsOptional,
  ValidateNested,
} from 'class-validator';

export class EventoConfigDto {
  @ApiProperty({
    example: false,
    description: 'Define se a galeria do evento será habilitada ou não',
    required: false,
  })
  @IsBoolean()
  galeriaAtivada: boolean;

  @ApiProperty({
    example: false,
    description:
      'Define se a galeria do evento requer curadoria para as imagens',
    required: false,
  })
  @IsBoolean()
  galeriaRequerCuradoria: boolean;
}

export class CriarEventoDto {
  @ApiProperty({
    example: 'Semana da Computação IX',
    description: 'Nome completo do evento',
  })
  @IsNotEmpty()
  @IsString()
  nome: string;

  @ApiProperty({
    example: 'Evento com palestras sobre a área de tecnologia',
    description: 'Descrição do evento',
  })
  @IsNotEmpty()
  @IsString()
  descricao: string;

  @ApiProperty({
    example: 'evento.contato@gmail.com',
    description: 'Email do responsável pelo evento para contato',
  })

  @IsString()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    example: 'https://sitedoevento.com.br',
    description: 'Site referente ao evento',
  })
  @IsOptional()
  @IsString()
  site: string;

  @ApiProperty({
    example: 'SECOM IX',
    description: 'Sigla do evento',
  })
  @IsOptional()
  @IsString()
  sigla: string;

  @ApiProperty({
    example: true,
    description: 'Define se um evento está ativo ou não',
  })
  @IsOptional()
  @IsBoolean()
  ativo: boolean;

  @ApiProperty({
    example: true,
    description: 'Define se um evento necessita de inscrição ou não',
  })
  @IsNotEmpty()
  @IsBoolean()
  precisaInscricao: boolean;

  @ApiProperty({
    example: '2004-02-28T18:25:42.246Z',
    description: 'Data de início do evento',
  })
  @IsNotEmpty()
  @IsDateString()
  dataInicio: string;

  @ApiProperty({
    example: '2004-03-01T18:25:42.246Z',
    description: 'Data de encerramento do evento',
  })
  @IsNotEmpty()
  @IsDateString()
  dataFim: string;

  @ApiProperty({
    example: '1d581964-946d-416e-b5fd-2e09f85fb83d',
    description: 'Id do endereço do eventoo',
  })
  @IsNotEmpty()
  @IsUUID()
  enderecoId: string;

  @ApiProperty({ type: EventoConfigDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => EventoConfigDto)
  configs?: EventoConfigDto;


  @ApiProperty({
    example: true,
    description: "Definição se precisa ou não de código para entrar no evento",
  })
  @IsNotEmpty()
  @IsBoolean()
  precisaCodigo: boolean;
}
