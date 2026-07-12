import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1726021464712 implements MigrationInterface {
    name = 'Migration1726021464712'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade_reacoes" DROP COLUMN "nota"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade_reacoes" ADD "nota" integer NOT NULL`);
    }

}
