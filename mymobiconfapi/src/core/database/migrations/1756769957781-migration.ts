import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1756769957781 implements MigrationInterface {
    name = 'Migration1756769957781'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_conexoes" ADD "createdAt" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "participante_conexoes" ADD "updatedAt" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "participante_conexoes" ADD "createdBy" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "participante_conexoes" ADD "updatedBy" character varying NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_conexoes" DROP COLUMN "updatedBy"`);
        await queryRunner.query(`ALTER TABLE "participante_conexoes" DROP COLUMN "createdBy"`);
        await queryRunner.query(`ALTER TABLE "participante_conexoes" DROP COLUMN "updatedAt"`);
        await queryRunner.query(`ALTER TABLE "participante_conexoes" DROP COLUMN "createdAt"`);
    }

}
