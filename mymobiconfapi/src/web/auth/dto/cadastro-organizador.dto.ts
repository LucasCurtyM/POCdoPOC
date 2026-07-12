import { PartialType } from '@nestjs/swagger';
import { CriarOrganizadorDTO } from 'src/web/organizadores/dto/criar-organizador.dto';

export class CadastroOrganizadorDto extends PartialType(CriarOrganizadorDTO) {}
