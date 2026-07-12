import { GaleriaImagemStatusSeeder } from './galeria_imagem_status.seeds';
import { ParticipanteConexoesStatusSeeder } from './participante_conexoes_status.seeds';
import { ParticipanteAcoesCategoriaSeeder } from './participante_acoes_categoria.seeds';
import { MissaoCategoriaSeeder } from './missao_categoria.seed';
import { AtividadeReacaoCategoriasSeeder } from './atividade_reacao_categorias.seeds';
import { AtividadeCategoriaSeeder } from './atividade_categoria.seeds';
import { AreasProfissionaisCategoriasSeeder } from './areas_profissionais_categorias.seeds';
import { EscolaridadeCategoriasSeeder } from './escolaridade_categorias.seeds';
import { ClienteOrganizadorRolesSeeder } from './cliente_organizador_roles.seeds';
import { CheckinEstandeCategoriaSeeder } from './checkin_estande_categoria.seed';

export const seeds = [
  AtividadeCategoriaSeeder,
  AtividadeReacaoCategoriasSeeder,
  MissaoCategoriaSeeder,
  ParticipanteAcoesCategoriaSeeder,
  ClienteOrganizadorRolesSeeder,
  EscolaridadeCategoriasSeeder,
  AreasProfissionaisCategoriasSeeder,
  ParticipanteConexoesStatusSeeder,
  GaleriaImagemStatusSeeder,
  CheckinEstandeCategoriaSeeder,
];
