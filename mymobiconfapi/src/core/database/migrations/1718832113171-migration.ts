import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1718832113171 implements MigrationInterface {
    name = 'Migration1718832113171'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade_avaliacoes" DROP COLUMN "categoriaId"`);
        await queryRunner.query(`ALTER TABLE "atividade_avaliacoes" DROP CONSTRAINT "FK_047eb79567e7204b456b4e4c231"`);
        await queryRunner.query(`ALTER TABLE "atividade_avaliacoes" ALTER COLUMN "avaliacaoCategoriaId" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "atividade_avaliacoes" ADD CONSTRAINT "FK_047eb79567e7204b456b4e4c231" FOREIGN KEY ("avaliacaoCategoriaId") REFERENCES "atividade_avaliacao_categorias"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade_avaliacoes" DROP CONSTRAINT "FK_047eb79567e7204b456b4e4c231"`);
        await queryRunner.query(`ALTER TABLE "atividade_avaliacoes" ALTER COLUMN "avaliacaoCategoriaId" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "atividade_avaliacoes" ADD CONSTRAINT "FK_047eb79567e7204b456b4e4c231" FOREIGN KEY ("avaliacaoCategoriaId") REFERENCES "atividade_avaliacao_categorias"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "atividade_avaliacoes" ADD "categoriaId" character varying NOT NULL`);
    }

}
