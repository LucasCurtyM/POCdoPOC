import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1730159077542 implements MigrationInterface {
    name = 'Migration1730159077542'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_avatar" ADD "content" bytea NOT NULL`);
        await queryRunner.query(`ALTER TABLE "evento_imagens" ADD "content" bytea NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_imagens" DROP COLUMN "content"`);
        await queryRunner.query(`ALTER TABLE "participante_avatar" DROP COLUMN "content"`);
    }

}
