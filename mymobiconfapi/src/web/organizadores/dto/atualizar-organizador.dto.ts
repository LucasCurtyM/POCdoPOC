import { PartialType } from '@nestjs/swagger';
import { CriarOrganizadorDTO } from './criar-organizador.dto';

export class AtualizarOrganizadorDto extends PartialType(CriarOrganizadorDTO) {}
