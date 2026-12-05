import { Sequelize } from 'sequelize-typescript';
import pg from 'pg';
import dotenv from 'dotenv';
import { models } from '../models';

dotenv.config();

function isLocalDatabase(): boolean {
  const configuredHost = process.env.DATABASE_URL
    ? (() => {
        try {
          return new URL(process.env.DATABASE_URL).hostname;
        } catch {
          return '';
        }
      })()
    : process.env.DB_HOST || '';

  return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(configuredHost.toLowerCase());
}

function validateIndividualConfig() {
  const required = ['DB_NAME', 'DB_USER', 'DB_PASSWORD', 'DB_HOST'];
  const missing = required.filter(key => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

function createSequelizeInstance(): Sequelize {
  const useSsl = !isLocalDatabase();
  const sequelizeConfig = {
    dialect: 'postgres' as const,
    dialectModule: pg,
    logging: false,
    dialectOptions: {
      // Local PostgreSQL commonly has SSL disabled; remote Neon connections require it.
      ssl: useSsl ? { require: true, rejectUnauthorized: false } : false,
      connectTimeout: 60000 // 60 seconds to allow Neon to wake up
    },
    pool: {
      max: 5,
      min: 0,
      acquire: 60000,
      idle: 10000
    },
  };

  let sequelize: Sequelize;

  if (process.env.DATABASE_URL) {
    sequelize = new Sequelize(process.env.DATABASE_URL, sequelizeConfig);
  } else {
    validateIndividualConfig();
    sequelize = new Sequelize(
      process.env.DB_NAME!,
      process.env.DB_USER!,
      process.env.DB_PASSWORD!,
      {
        ...sequelizeConfig,
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || '5432', 10),
      }
    );
  }

  // Add models to the Sequelize instance
  sequelize.addModels(models);

  return sequelize;
}

let sequelize: Sequelize | null = null;

export function getSequelize(): Sequelize {
  if (!sequelize) {
    sequelize = createSequelizeInstance();
  }
  return sequelize;
}

// Export a getter function for lazy initialization
export default { getSequelize };
