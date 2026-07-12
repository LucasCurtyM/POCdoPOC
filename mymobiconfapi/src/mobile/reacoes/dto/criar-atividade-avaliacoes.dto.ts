import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsUUID } from 'class-validator';

export class CriarAtividadeReacoesDto {
  @ApiProperty({
    example: '81c9e555-160b-4410-a459-8b2c129143ba',
    description: 'ID da atividade que está sendo avaliada',
  })
  @IsNotEmpty()
  @IsUUID()
  atividadeId: string;

  @ApiProperty({
    example: '57c01eee-8098-41fc-a2e8-5b18573c379d',
    description:
      'ID de uma tabela atividade_reacao_categorias, que descreve qual tópico está sendo avaliado',
  })
  @IsNotEmpty()
  @IsUUID()
  reacaoCategoriaId: string;
}
