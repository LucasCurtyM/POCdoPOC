import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ConfirmarPresencaAtividadeDto {
  @ApiProperty({
    description: 'Código QR lido para confirmação',
    example: 'CODE123',
  })
  @IsNotEmpty()
  @IsString()
  code: string;

  @ApiProperty({
    description: 'ID do Evento',
    example: '550e8400-e29b-41d4-a716-446655440000',
    required: true,
  })
  @IsNotEmpty()
  @IsString()
  eventoId: string;
}
