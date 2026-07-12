import { PartialType } from '@nestjs/swagger';
import { CriarEventoEstandesDto } from './criar-evento-estandes.dto';

export class UpdateEventoEstandesDto extends PartialType(
  CriarEventoEstandesDto
) {}
