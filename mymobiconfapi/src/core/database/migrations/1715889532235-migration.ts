import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1715889532235 implements MigrationInterface {
    name = 'Migration1715889532235'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade" DROP CONSTRAINT "FK_1fe7c9162114bbae0972e5f8cdc"`);
        await queryRunner.query(`ALTER TABLE "atividade" DROP COLUMN "atividadeCategoriaId"`);
        await queryRunner.query(`ALTER TABLE "atividade" DROP COLUMN "categoriaId"`);
        await queryRunner.query(`ALTER TABLE "atividade" ADD "categoriaId" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "atividade" ADD CONSTRAINT "FK_76f48b40c32158123051b7a4827" FOREIGN KEY ("categoriaId") REFERENCES "atividade_categorias"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade" DROP CONSTRAINT "FK_76f48b40c32158123051b7a4827"`);
        await queryRunner.query(`ALTER TABLE "atividade" DROP COLUMN "categoriaId"`);
        await queryRunner.query(`ALTER TABLE "atividade" ADD "categoriaId" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "atividade" ADD "atividadeCategoriaId" uuid`);
        await queryRunner.query(`ALTER TABLE "atividade" ADD CONSTRAINT "FK_1fe7c9162114bbae0972e5f8cdc" FOREIGN KEY ("atividadeCategoriaId") REFERENCES "atividade_categorias"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
