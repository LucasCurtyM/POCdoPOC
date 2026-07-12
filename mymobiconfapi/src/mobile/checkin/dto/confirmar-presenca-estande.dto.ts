import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ConfirmarPresencaEstandeDto {
  @ApiProperty({
    description: 'Código QR lido para confirmação (ID do estande)',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsNotEmpty()
  @IsString()
  code: string;
}
