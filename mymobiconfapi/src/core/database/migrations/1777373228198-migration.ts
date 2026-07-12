import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1777373228198 implements MigrationInterface {
    name = 'Migration1777373228198'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "token_recuperacao_senha" DROP CONSTRAINT "UQ_e96e978ce6556f97b6c443ade58"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "token_recuperacao_senha" ADD CONSTRAINT "UQ_e96e978ce6556f97b6c443ade58" UNIQUE ("token")`);
    }
}
