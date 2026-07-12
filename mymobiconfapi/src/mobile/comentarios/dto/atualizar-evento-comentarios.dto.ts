import { PartialType } from '@nestjs/swagger';
import { CriarEventoComentarioDto } from './criar-evento-comentarios.dto';

export class UpdateEventoComentarioDto extends PartialType(
  CriarEventoComentarioDto
) { }
