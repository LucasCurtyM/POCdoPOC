import { IsOptional, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PaginacaoDto } from 'src/core/utils/paginacao.dto';

export class GetDuvidasQueryParamsDTO extends PaginacaoDto {
  @ApiProperty({
    required: false,
    description: 'ID da atividade para filtrar dúvidas',
  })
  @IsOptional()
  @IsUUID()
  atividadeId?: string;
}
