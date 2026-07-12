import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { PaginacaoDto } from 'src/core/utils/paginacao.dto';

export class GetDuvidasQueryParamsDTO extends PaginacaoDto {
  @ApiProperty({
    description: 'ID da Atividade para filtrar as dúvidas',
    required: false,
    type: String,
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  atividadeId?: string;

  @ApiProperty({
    description:
      'ID do Evento para filtrar as dúvidas (caso atividadeId não seja informado)',
    required: false,
    type: String,
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  eventoId?: string;
}
