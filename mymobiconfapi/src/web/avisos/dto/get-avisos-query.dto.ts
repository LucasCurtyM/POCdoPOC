import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
import { PaginacaoDto } from 'src/core/utils/paginacao.dto';

export class GetAvisosQueryParamsDTO extends PaginacaoDto {
  @ApiProperty({
    description: 'ID do Evento para filtrar os avisos',
    required: true,
    type: String,
    format: 'uuid',
  })
  @IsUUID()
  eventoId: string;
}
