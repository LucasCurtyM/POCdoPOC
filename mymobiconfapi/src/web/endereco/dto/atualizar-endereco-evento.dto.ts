import { PartialType } from '@nestjs/swagger';
import { CriarEnderecoEventoDto } from './criar-endereco-evento.dto';

export class AtualizarEnderecoEventoDto extends PartialType(
  CriarEnderecoEventoDto
) {}
