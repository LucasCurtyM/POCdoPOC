import { DataSource, DataSourceOptions } from 'typeorm';
import * as dotenv from 'dotenv';
import { entities } from '../entities/entities';
import { seeds } from './seeds/seeds';
import { SeederOptions } from 'typeorm-extension';

dotenv.config();

export const dataSourceOptions: DataSourceOptions & SeederOptions = {
  type: 'postgres',
  host: process.env.POSTGRES_HOST,
  port: Number(process.env.POSTGRES_PORT),
  database: process.env.POSTGRES_DB,
  username: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  synchronize: false,
  logging: false,
  dropSchema: false,
  entities: entities,
  migrations: [`${__dirname}/migrations/*{.ts,.js}`],
  seeds: seeds,
  seedTracking: true,
  ssl: process.env.SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  poolSize: 20,
};

const dataSource = new DataSource(dataSourceOptions);
export default dataSource;
