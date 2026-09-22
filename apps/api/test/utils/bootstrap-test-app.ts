import { INestApplication, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { MongoMemoryServer } from "mongodb-memory-server";
import { AppModule } from "../../src/app.module";
import { API_PREFIX } from "@watergo/config";

export interface TestAppContext {
  app: INestApplication;
  mongod: MongoMemoryServer;
}

export async function bootstrapTestApp(): Promise<TestAppContext> {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  process.env.NODE_ENV = "test";
  process.env.PORT = "0";
  process.env.JWT_ACCESS_SECRET ??= "dev_access_secret_change_me_please_1234567890";
  process.env.JWT_REFRESH_SECRET ??= "dev_refresh_secret_change_me_please_1234567890";
  process.env.JWT_ACCESS_TTL ??= "15m";
  process.env.JWT_REFRESH_TTL_DAYS ??= "30";
  process.env.REDIS_HOST ??= "localhost";
  process.env.REDIS_PORT ??= "6379";
  process.env.RABBITMQ_URL ??= "amqp://watergo:watergo@localhost:5672";
  process.env.CORS_ORIGINS ??= "http://localhost:5173";
  process.env.UPLOAD_DIR ??= "./uploads-test";
  process.env.MAX_UPLOAD_SIZE_BYTES ??= "8388608";
  process.env.RATE_LIMIT_TTL ??= "60";
  process.env.RATE_LIMIT_MAX ??= "1000";

  const app = await NestFactory.create(AppModule, { logger: false });
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  await app.init();

  return { app, mongod };
}

export async function shutdownTestApp(ctx: TestAppContext): Promise<void> {
  await ctx.app.close();
  await ctx.mongod.stop();
}
