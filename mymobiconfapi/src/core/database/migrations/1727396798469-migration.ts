import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1727396798469 implements MigrationInterface {
    name = 'Migration1727396798469'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "missao" DROP COLUMN "entidadeId"`);
        await queryRunner.query(`ALTER TABLE "missao" ADD "entidadeId" uuid`);
        await queryRunner.query(`ALTER TABLE "missao" ADD CONSTRAINT "FK_73101565e38db4d4a2981dddc70" FOREIGN KEY ("entidadeId") REFERENCES "questionario"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "missao" DROP CONSTRAINT "FK_73101565e38db4d4a2981dddc70"`);
        await queryRunner.query(`ALTER TABLE "missao" DROP COLUMN "entidadeId"`);
        await queryRunner.query(`ALTER TABLE "missao" ADD "entidadeId" character varying NOT NULL`);
    }

}
