import { PartialType } from '@nestjs/mapped-types';
import { CriarDuvidaDto } from './criar-duvida.dto';

export class AtualizarDuvidaDto extends PartialType(CriarDuvidaDto) {}
