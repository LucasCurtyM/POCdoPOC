import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1736971625808 implements MigrationInterface {
    name = 'Migration1736971625808'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "questionario_tags_tag" ("questionarioId" uuid NOT NULL, "tagId" uuid NOT NULL, CONSTRAINT "PK_19cf51ab74a87f9e6cff33c6ee2" PRIMARY KEY ("questionarioId", "tagId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_54204babbcc1a47dc1533b4e5e" ON "questionario_tags_tag" ("questionarioId") `);
        await queryRunner.query(`CREATE INDEX "IDX_79bbcce7c359c4108592dad3f3" ON "questionario_tags_tag" ("tagId") `);
        await queryRunner.query(`ALTER TABLE "questionario_tags_tag" ADD CONSTRAINT "FK_54204babbcc1a47dc1533b4e5e0" FOREIGN KEY ("questionarioId") REFERENCES "questionario"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "questionario_tags_tag" ADD CONSTRAINT "FK_79bbcce7c359c4108592dad3f36" FOREIGN KEY ("tagId") REFERENCES "tag"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "questionario_tags_tag" DROP CONSTRAINT "FK_79bbcce7c359c4108592dad3f36"`);
        await queryRunner.query(`ALTER TABLE "questionario_tags_tag" DROP CONSTRAINT "FK_54204babbcc1a47dc1533b4e5e0"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_79bbcce7c359c4108592dad3f3"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_54204babbcc1a47dc1533b4e5e"`);
        await queryRunner.query(`DROP TABLE "questionario_tags_tag"`);
    }

}
