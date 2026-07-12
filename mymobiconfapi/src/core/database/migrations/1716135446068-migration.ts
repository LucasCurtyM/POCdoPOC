import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1716135446068 implements MigrationInterface {
    name = 'Migration1716135446068'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade" DROP COLUMN "dataInicio"`);
        await queryRunner.query(`ALTER TABLE "atividade" ADD "dataInicio" TIMESTAMP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "atividade" DROP COLUMN "dataFim"`);
        await queryRunner.query(`ALTER TABLE "atividade" ADD "dataFim" TIMESTAMP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade" DROP COLUMN "dataFim"`);
        await queryRunner.query(`ALTER TABLE "atividade" ADD "dataFim" date NOT NULL`);
        await queryRunner.query(`ALTER TABLE "atividade" DROP COLUMN "dataInicio"`);
        await queryRunner.query(`ALTER TABLE "atividade" ADD "dataInicio" date NOT NULL`);
    }

}
