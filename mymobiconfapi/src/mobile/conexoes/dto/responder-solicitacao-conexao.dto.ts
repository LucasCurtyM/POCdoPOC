import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class ResponderSolicitacaoConexaoDTO {
  @ApiProperty({
    example: 'aceito',
    description: 'resposta da solicitação de conexão',
  })
  @IsString()
  @IsNotEmpty()
  status: string;

  @ApiProperty({
    example: '1c950519-e967-4bf0-b9d0-8fedd90ee251',
    description: 'id da solicitação',
  })
  @IsUUID()
  @IsNotEmpty()
  id: string;
}
