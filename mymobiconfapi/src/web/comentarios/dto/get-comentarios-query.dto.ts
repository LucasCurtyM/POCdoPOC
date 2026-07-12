import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
import { PaginacaoDto } from 'src/core/utils/paginacao.dto';

export class GetComentariosQueryParamsDTO extends PaginacaoDto {
  @ApiProperty({
    description: 'ID do Evento para filtrar os comentários',
    required: true,
    type: String,
    format: 'uuid',
  })
  @IsUUID()
  eventoId: string;
}
