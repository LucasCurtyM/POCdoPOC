import { PartialType } from '@nestjs/swagger';
import { CriarEnderecoEventoLugarDto } from './criar-endereco-evento-lugar.dto';

export class AtualizarEnderecoEventoLugarDto extends PartialType(
  CriarEnderecoEventoLugarDto
) {}
