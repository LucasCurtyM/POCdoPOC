import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1774969875915 implements MigrationInterface {
    name = 'Migration1774969875915'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_cache_version" DROP CONSTRAINT "FK_evento_cache_version_evento"`);
        await queryRunner.query(`ALTER TABLE "evento_cache_version" ADD CONSTRAINT "FK_36df1f72c6c89161a6eb15fbf37" FOREIGN KEY ("eventoId") REFERENCES "evento"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_cache_version" DROP CONSTRAINT "FK_36df1f72c6c89161a6eb15fbf37"`);
        await queryRunner.query(`ALTER TABLE "evento_cache_version" ADD CONSTRAINT "FK_evento_cache_version_evento" FOREIGN KEY ("eventoId") REFERENCES "evento"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

}
