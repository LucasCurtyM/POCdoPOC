import { PartialType } from '@nestjs/mapped-types';
import { CriarEventoDto } from './criar-evento.dto';

export class UpdateEventoDto extends PartialType(CriarEventoDto) {}
