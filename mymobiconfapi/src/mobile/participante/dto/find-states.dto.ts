import { ApiProperty } from '@nestjs/swagger';

export class FindStatesDTO {
  @ApiProperty({
    example: 'MG',
    description: 'Código ISO do estado',
  })
  isoCode: string;

  @ApiProperty({
    example: 'Minas Gerais',
    description: 'Nome do estado',
  })
  name: string;
}
