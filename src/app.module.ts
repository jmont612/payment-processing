import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { PaymentModule } from './payment/payment.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (config: Record<string, unknown>) => {
        const requiredKeys = [
          'DB_HOST',
          'DB_PORT',
          'DB_USERNAME',
          'DB_PASSWORD',
          'DB_NAME',
          'JWT_SECRET',
        ] as const;

        const missing = requiredKeys.filter((key) => {
          const value = config[key];
          return (
            value === undefined ||
            value === null ||
            typeof value !== 'string' ||
            value.trim() === ''
          );
        });

        if (missing.length > 0) {
          throw new Error(
            `Faltan variables de entorno requeridas: ${missing.join(', ')}`,
          );
        }

        const dbPort = Number(config.DB_PORT);
        if (!Number.isFinite(dbPort) || dbPort <= 0) {
          throw new Error('DB_PORT debe ser un número válido');
        }

        return {
          ...config,
          DB_PORT: dbPort,
        };
      },
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_NAME'),
        autoLoadEntities: true,
        synchronize: true,
      }),
    }),
    AuthModule,
    PaymentModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
