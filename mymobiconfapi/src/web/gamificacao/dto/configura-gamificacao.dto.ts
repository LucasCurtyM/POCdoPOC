import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsBoolean,
  IsNumber,
  IsString,
  IsArray,
  IsDateString,
  IsOptional,
  IsUUID,
} from 'class-validator';

export class MissaoConfig {
  @ApiProperty({
    example: '2ab6cd4d-2089-499d-b4a1-948056c98371',
    description:
      'Id de um registro da tabela missao_categorias, que especifica qual é a categoria da missão',
  })
  @IsString()
  @IsUUID()
  @IsNotEmpty()
  categoriaId: string;

  @ApiProperty({
    example: '2ab6cd4d-2089-499d-b4a1-948056c98371',
    description:
      'Id de uma entidade especifica (questionário/atividade/etc) (Não é obrigatório)',
  })
  @IsString()
  @IsUUID()
  entidadeId: string;

  @ApiProperty({
    example: '15',
    description: 'Número de ações necessárias para concluir a missão',
  })
  @IsNumber()
  @IsNotEmpty()
  n: number;

  @ApiProperty({
    example: '2024-09-15',
    description: 'Data de quando a missão deve acontecer (NÃO É OBRIGATÓRIO)',
  })
  @IsDateString()
  @IsNotEmpty()
  dia: string;
}

export class ConfiguracaoGamificacaoComTag {
  @ApiProperty({
    example: '2ab6cd4d-2089-499d-b4a1-948056c98371',
    description: 'Id da tag (subevento) que a gamificação será associada',
  })
  @IsString()
  @IsUUID('4', { each: true })
  @IsNotEmpty()
  tagId: string;

  @ApiProperty({
    example: 'true',
    description: 'Gamificação está ativa ou não',
  })
  @IsBoolean()
  @IsNotEmpty()
  ativo: boolean;

  @ApiProperty({
    example: '20',
    description: 'Número total de missões por participante',
  })
  @IsNumber()
  @IsNotEmpty()
  numeroMissoes: number;

  @ApiProperty({
    example: 'Sorteio de um PS4 + Brindes por conclusão das missões',
    description: 'Descrição do prêmio do sorteio',
  })
  @IsString()
  @IsNotEmpty()
  premio: string;

  @ApiProperty({
    description: 'Array de configurações das missões',
  })
  @IsArray()
  @IsNotEmpty()
  missoesConfig: MissaoConfig[];
}

export class ConfigurarGamificacaoDto {
  @ApiProperty({
    example: '2ab6cd4d-2089-499d-b4a1-948056c98371',
    description:
      'Id de uma gamificação existente (Necessário no caso de atualizar gamificação)',
  })
  @IsOptional()
  @IsUUID('4')
  gamificationId: string;

  @ApiProperty({
    example: 'true',
    description: 'Gamificação está ativa ou não',
  })
  @IsBoolean()
  @IsNotEmpty()
  ativo: boolean;

  @ApiProperty({
    example: '20',
    description: 'Número total de missões por participante',
  })
  @IsNumber()
  @IsNotEmpty()
  numeroMissoes: number;

  @ApiProperty({
    example: 'Sorteio de um PS4 + Brindes por conclusão das missões',
    description: 'Descrição do prêmio do sorteio',
  })
  @IsString()
  @IsNotEmpty()
  premio: string;

  @ApiProperty({
    example:
      '[2ab6cd4d-2089-499d-b4a1-948056c98371, 2ab6cd4d-2089-499d-b4a1-948056c98371]',
    description: 'Lista de tags associadas a gamificação',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  tagIds: string[];

  @ApiProperty({
    type: [MissaoConfig],
    description: 'Array de configurações de missão',
  })
  @IsNotEmpty()
  @IsArray()
  missoesEventoConfig: MissaoConfig[];
}
