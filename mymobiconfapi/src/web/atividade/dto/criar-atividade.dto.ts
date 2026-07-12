import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AtividadeConfiguracaoDto {
  @ApiProperty({
    example: true,
    description: 'Define se a atividade permite check-in dos participantes',
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  checkin?: boolean;

  @ApiProperty({
    example: true,
    description: 'Define se a atividade permite perguntas dos participantes',
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  perguntar?: boolean;
}

export class CriarAtividadeDto {
  @ApiProperty({
    example: 'Palestra 1',
    description: 'Nome dado à atividade',
  })
  @IsNotEmpty()
  @IsString()
  nome: string;

  @ApiProperty({
    example:
      'Nesta palestra veremos um pouco sobre o projeto desenvolvido pelo cientista da computação José Oliveira da Silva, que desenvolveu juntamente com sua equipe um novo tipo de criptografia de dados',
    description: 'Descreve em detalhes o que será realizado na atividade',
  })
  @IsNotEmpty()
  @IsString()
  descricao: string;

  @ApiProperty({
    example: '2ab6cd4d-2089-499d-b4a1-948056c98371',
    description:
      'Id de uma coluna da tabela endereco_evento_lugar, que especifica qual o lugar do endereço será realizada a atividade',
  })
  @IsNotEmpty()
  @IsUUID()
  lugarId: string;

  @ApiProperty({
    example: '2ab6cd4d-2089-499d-b4a1-948056c98371',
    description:
      'Id de uma coluna da tabela atividade_categorias, que especifica qual é a categoria da atividade',
  })
  @IsOptional()
  @IsUUID()
  categoriaId: string;

  @ApiProperty({
    example: '1c950519-e967-4bf0-b9d0-8fedd90ee251',
    description: 'Ids de uma tabela atividade_tag',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  tagIds: string[];

  @ApiProperty({
    example: '89473a8c-84ef-455a-be34-f9e7c08a8ddc',
    description:
      'Id de uma coluna da tabela evento, que especifica qual é o evento que a atividade pertence',
  })
  @IsNotEmpty()
  @IsUUID()
  eventoId: string;

  @ApiProperty({
    example: '2024-03-01T14:00:00.000Z',
    description: 'Data de início da atividade',
  })
  @IsNotEmpty()
  @IsDateString()
  dataInicio: string;

  @ApiProperty({
    example: '2024-03-01T16:00:00.000Z',
    description: 'Data do fim da atividade',
  })
  @IsNotEmpty()
  @IsDateString()
  dataFim: string;

  @ApiPropertyOptional({
    description: 'Configurações opcionais da atividade',
    type: AtividadeConfiguracaoDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => AtividadeConfiguracaoDto)
  configuracoes?: AtividadeConfiguracaoDto;
}
