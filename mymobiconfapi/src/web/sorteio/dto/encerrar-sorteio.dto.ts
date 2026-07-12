import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsNotEmpty, IsString } from 'class-validator';

export class NumeroDados {
  @ApiProperty({
    example: true,
    description: 'Se o participante resgatou o prêmio=true',
  })
  @IsNotEmpty()
  @IsBoolean()
  resgatado: boolean;

  @ApiProperty({
    example: '2ab6cd4d-2089-499d-b4a1-948056c98371',
    description: 'Id do número do participante',
  })
  @IsNotEmpty()
  @IsString()
  numeroId: string;
}

export class EncerrarSorteioDto {
  @ApiProperty({
    example: '2ab6cd4d-2089-499d-b4a1-948056c98371',
    description: 'Números sorteados durante o sorteio',
  })
  @IsNotEmpty()
  @IsArray()
  numerosSorteados: NumeroDados[];
}
