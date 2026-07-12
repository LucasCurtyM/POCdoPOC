import { Type } from 'class-transformer';
import { IsArray, ValidateNested } from 'class-validator';
import { CriarAtividadeDto } from '../../atividade/dto/criar-atividade.dto';

export class CreateBulkActivitiesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CriarAtividadeDto)
  activities: CriarAtividadeDto[];
}