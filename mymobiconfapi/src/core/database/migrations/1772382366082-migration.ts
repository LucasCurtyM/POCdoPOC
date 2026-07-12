import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1772382366082 implements MigrationInterface {
    name = 'Migration1772382366082'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "evento_cache_version" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "cacheVersion" integer NOT NULL,
                "eventoId" uuid NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_evento_cache_version" PRIMARY KEY ("id"),
                CONSTRAINT "UQ_evento_cache_version_eventoId" UNIQUE ("eventoId"),
                CONSTRAINT "FK_evento_cache_version_evento" FOREIGN KEY ("eventoId") REFERENCES "evento"("id") ON DELETE CASCADE
            )
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE IF EXISTS "evento_cache_version"`);
    }
}
