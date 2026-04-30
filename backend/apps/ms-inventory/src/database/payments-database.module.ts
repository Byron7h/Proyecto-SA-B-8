import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from '../domain/entitites/payment.entity';

function parseDatabaseUrl(url: string) {
  try {
    const u = new URL(url);
    const [username, password] = (u.username || '').length ? [u.username, u.password] : [undefined, undefined];
    return {
      host: u.hostname,
      port: Number(u.port) || 5432,
      username,
      password,
      database: u.pathname ? u.pathname.replace(/^\//, '') : undefined,
    };
  } catch (e) {
    return null;
  }
}

const paymentsUrl = process.env.DATABASE_URL_PAYMENTS ?? process.env.DATABASE_URL ?? 'postgresql://payments_user:payments_password@localhost:5433/payments';
const parsed: any = parseDatabaseUrl(paymentsUrl) || {};

@Module({
  imports: [
    TypeOrmModule.forRoot({
      name: 'payments',
      type: 'postgres',
      host: parsed.host ?? 'localhost',
      port: parsed.port ?? 5433,
      username: parsed.username ?? 'payments_user',
      password: parsed.password ?? 'payments_password',
      database: parsed.database ?? 'payments',
      autoLoadEntities: true,
      synchronize: false,
      ssl: {
        rejectUnauthorized: false,
      },
      extra: {
        options: '-c timezone=America/Guatemala',
      },
    }),
    TypeOrmModule.forFeature([Payment], 'payments'),
  ],
  exports: [TypeOrmModule],
})
export class PaymentsDatabaseModule {}