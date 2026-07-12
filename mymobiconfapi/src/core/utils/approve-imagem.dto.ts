import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';
export class ApproveImagemDto {
  @ApiProperty({ description: 'Indica se a imagem foi aprovada ou reprovada' })
  @IsBoolean()
  aprovada: boolean;
}