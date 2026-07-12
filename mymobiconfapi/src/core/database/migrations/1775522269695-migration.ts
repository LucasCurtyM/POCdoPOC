import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1775522269695 implements MigrationInterface {
    name = 'Migration1775522269695'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_estandes" ADD "lugarId" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "evento_estandes" ADD CONSTRAINT "FK_01257fa11fdf35d50e8c8051b30" FOREIGN KEY ("lugarId") REFERENCES "endereco_evento_lugares"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_estandes" DROP CONSTRAINT "FK_01257fa11fdf35d50e8c8051b30"`);
        await queryRunner.query(`ALTER TABLE "evento_estandes" DROP COLUMN "lugarId"`);
    }

}
