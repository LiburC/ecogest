import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { AdminSeedService } from './admin-seed.service.js';
import { JwtStrategy } from './jwt.strategy.js';
import { Usuario } from './usuario.entity.js';
import { Captcha } from './captcha/captcha.entity.js';
import { CaptchaService } from './captcha/captcha.service.js';
import { LogsModule } from '../logs/logs.module.js';
import { CorreoModule } from '../correo/correo.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Usuario, Captcha]),
    PassportModule,
    LogsModule,
    CorreoModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: 3600 },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, CaptchaService, AdminSeedService],
})
export class AuthModule {}
