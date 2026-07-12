import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1738176321631 implements MigrationInterface {
    name = 'Migration1738176321631'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "gamificacao_tags_tag" ("gamificacaoId" uuid NOT NULL, "tagId" uuid NOT NULL, CONSTRAINT "PK_c0cf6cd9ccc7bac0157a00eb713" PRIMARY KEY ("gamificacaoId", "tagId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_8b8fb0cdc22ab689861cf177a4" ON "gamificacao_tags_tag" ("gamificacaoId") `);
        await queryRunner.query(`CREATE INDEX "IDX_c2fc09ba9f559f21deac35e068" ON "gamificacao_tags_tag" ("tagId") `);
        await queryRunner.query(`ALTER TABLE "gamificacao_tags_tag" ADD CONSTRAINT "FK_8b8fb0cdc22ab689861cf177a47" FOREIGN KEY ("gamificacaoId") REFERENCES "gamificacao"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "gamificacao_tags_tag" ADD CONSTRAINT "FK_c2fc09ba9f559f21deac35e0680" FOREIGN KEY ("tagId") REFERENCES "tag"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "gamificacao_tags_tag" DROP CONSTRAINT "FK_c2fc09ba9f559f21deac35e0680"`);
        await queryRunner.query(`ALTER TABLE "gamificacao_tags_tag" DROP CONSTRAINT "FK_8b8fb0cdc22ab689861cf177a47"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c2fc09ba9f559f21deac35e068"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_8b8fb0cdc22ab689861cf177a4"`);
        await queryRunner.query(`DROP TABLE "gamificacao_tags_tag"`);
    }

}
