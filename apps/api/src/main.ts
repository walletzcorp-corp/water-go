import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { ConfigService } from "@nestjs/config";
import { ValidationPipe } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import helmet from "helmet";
import { join } from "node:path";
import { existsSync, mkdirSync } from "node:fs";
import { AppModule } from "./app.module";
import { AppConfig } from "./config/configuration";
import { API_PREFIX } from "@watergo/config";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService<AppConfig, true>);

  // Atrás do nginx: o IP do usuário vem no X-Forwarded-For. Sem isso, o limite de
  // requisições e a auditoria de login veriam todo mundo com o IP do proxy.
  if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY));

  const uploadDir = configService.get("uploadDir", { infer: true });
  if (!existsSync(uploadDir)) {
    mkdirSync(uploadDir, { recursive: true });
  }

  app.use(
    helmet({
      // As fotos/assinaturas em /uploads são consumidas via <img> pelo
      // frontend web e pelo app do motorista, sempre em origem diferente
      // da API. O padrão "same-origin" do Helmet bloquearia o carregamento
      // dessas imagens no navegador mesmo com CORS habilitado.
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );
  app.enableCors({
    origin: configService.get("corsOrigins", { infer: true }),
    credentials: true,
  });

  app.setGlobalPrefix(API_PREFIX, { exclude: ["/uploads/(.*)"] });
  app.useStaticAssets(join(process.cwd(), uploadDir), { prefix: "/uploads" });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle("WaterGo API")
    .setDescription("API do sistema de logística de entrega de água WaterGo")
    .setVersion("1.0")
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("api/docs", app, document);

  const port = configService.get("port", { infer: true });
  await app.listen(port);
  console.log(`WaterGo API rodando em http://localhost:${port}/${API_PREFIX}`);
}

bootstrap();
