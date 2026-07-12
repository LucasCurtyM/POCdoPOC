import { IsNotEmpty, IsUUID } from 'class-validator';
import { PaginacaoDto } from 'src/core/utils/paginacao.dto';

export class GetSalasQueryParamsDto extends PaginacaoDto {
  @IsNotEmpty()
  @IsUUID()
  enderecoId: string;
}
