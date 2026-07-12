import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1756747007520 implements MigrationInterface {
    name = 'Migration1756747007520'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_escolaridade_categorias" ADD CONSTRAINT "UQ_3d19519365d904c803ef2092136" UNIQUE ("nome")`);
        await queryRunner.query(`ALTER TABLE "participante_areas_profissionais_categorias" ADD CONSTRAINT "UQ_f587aa2e0441ab9a4f33f151c2b" UNIQUE ("nome")`);
        await queryRunner.query(`ALTER TABLE "missao_categoria" ADD CONSTRAINT "UQ_a1d1883489443565eefc9b945c9" UNIQUE ("nome")`);
        await queryRunner.query(`ALTER TABLE "cliente_organizadores_roles" ADD CONSTRAINT "UQ_daf41aff55a3b29c0141898b1cf" UNIQUE ("nome")`);
        await queryRunner.query(`ALTER TABLE "participante_acoes_categoria" ADD CONSTRAINT "UQ_7951c0c6decd1c76e7a18d40031" UNIQUE ("nome")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_acoes_categoria" DROP CONSTRAINT "UQ_7951c0c6decd1c76e7a18d40031"`);
        await queryRunner.query(`ALTER TABLE "cliente_organizadores_roles" DROP CONSTRAINT "UQ_daf41aff55a3b29c0141898b1cf"`);
        await queryRunner.query(`ALTER TABLE "missao_categoria" DROP CONSTRAINT "UQ_a1d1883489443565eefc9b945c9"`);
        await queryRunner.query(`ALTER TABLE "participante_areas_profissionais_categorias" DROP CONSTRAINT "UQ_f587aa2e0441ab9a4f33f151c2b"`);
        await queryRunner.query(`ALTER TABLE "participante_escolaridade_categorias" DROP CONSTRAINT "UQ_3d19519365d904c803ef2092136"`);
    }

}
