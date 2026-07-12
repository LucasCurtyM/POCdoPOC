import { PartialType } from '@nestjs/mapped-types';
import { CriarEventoPatrocinadoresDto } from './criar-evento-patrocinadores.dto';

export class UpdateEventoPatrocinadoresDto extends PartialType(
  CriarEventoPatrocinadoresDto
) {}
