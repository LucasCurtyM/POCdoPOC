import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1726194867597 implements MigrationInterface {
    name = 'Migration1726194867597'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "missao_participante" ADD "dia" date NOT NULL`);
        await queryRunner.query(`ALTER TABLE "missao" DROP COLUMN "dia"`);
        await queryRunner.query(`ALTER TABLE "missao" ADD "dia" date`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "missao" DROP COLUMN "dia"`);
        await queryRunner.query(`ALTER TABLE "missao" ADD "dia" TIMESTAMP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "missao_participante" DROP COLUMN "dia"`);
    }

}
