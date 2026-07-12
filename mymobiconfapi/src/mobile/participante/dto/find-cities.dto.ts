import { ApiProperty } from '@nestjs/swagger';

export class FindCitiesDTO {
  @ApiProperty({
    example: 'Belo Horizonte',
    description: 'Nome da cidade',
  })
  name: string;
}
