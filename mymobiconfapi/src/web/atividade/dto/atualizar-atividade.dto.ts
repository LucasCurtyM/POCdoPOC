import { PartialType } from '@nestjs/mapped-types';
import { CriarAtividadeDto } from './criar-atividade.dto';

export class AtualizarAtividadeDto extends PartialType(CriarAtividadeDto) {}
