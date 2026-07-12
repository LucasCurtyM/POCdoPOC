import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CriarEnderecoEventoLugarDto {
  @ApiProperty({
    example: 'Laboratório de biologia',
    description: 'Nome do lugar do endereço que será feita a atividade',
  })
  @IsNotEmpty()
  @IsString()
  nome: string;

  @ApiProperty({
    example: 'Prédio principal, primeiro andar, Sala 14',
    description: 'Descreve detalhes para complementar a localização do lugar',
  })
  @IsNotEmpty()
  @IsString()
  detalhes: string;

  @ApiProperty({
    example: 'c1815a97-a16f-4aa7-9622-d493e6ad32e0',
    description: 'ID do endereço deste lugar',
  })
  @IsNotEmpty()
  @IsUUID()
  enderecoId: string;
}
