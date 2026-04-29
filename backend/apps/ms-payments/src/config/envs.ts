import 'dotenv/config';
import * as joi from 'joi';

interface EnvVars {
  PORT: number;
  NATS_SERVERS: string;
  DATABASE_URL: string;
  STRIPE_KEY: string;
  STRIPE_SUCCESS_URL: string;
  STRIPE_CANCEL_URL: string;
  WEBHOOK_SECRET: string;
  NODE_ENV: string;
}

const envsSchema = joi
  .object({
    PORT: joi.number().required(),
    NATS_SERVERS: joi.string().required(),
    DATABASE_URL: joi.string().required(),
    STRIPE_KEY: joi.string().required(),
    STRIPE_SUCCESS_URL: joi.string().required(),
    STRIPE_CANCEL_URL: joi.string().required(),
    WEBHOOK_SECRET: joi.string().required(),
    NODE_ENV: joi.string().valid('dev', 'prod').required(),
  })
  .unknown(true);

const { error, value } = envsSchema.validate(process.env);

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

const envVars: EnvVars = value;

export const envs = {
  port: envVars.PORT,
  natsServers: envVars.NATS_SERVERS.split(',').map(server => server.trim()),
  databaseUrl: envVars.DATABASE_URL,
  stripeKey: envVars.STRIPE_KEY.trim(),  // Trim whitespace
  stripeSuccessUrl: envVars.STRIPE_SUCCESS_URL,
  stripeCancelUrl: envVars.STRIPE_CANCEL_URL,
  webhookSecret: envVars.WEBHOOK_SECRET.trim(),  // Trim whitespace
  nodeEnv: envVars.NODE_ENV,
};
