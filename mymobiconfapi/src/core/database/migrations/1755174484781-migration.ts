import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1755174484781 implements MigrationInterface {
    name = 'Migration1755174484781'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "cliente_organizadores" DROP CONSTRAINT "UQ_73f036e779f5a0ddc7453710f8b"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "cliente_organizadores" ADD CONSTRAINT "UQ_73f036e779f5a0ddc7453710f8b" UNIQUE ("email")`);
    }

}
