import "reflect-metadata";
import { randomBytes } from "node:crypto";
import { NestFactory } from "@nestjs/core";
import { Role } from "@watergo/contracts";
import { AppModule } from "../app.module";
import { UsersService } from "../modules/users/users.service";

/**
 * Cria o primeiro administrador (pode rodar em produção, ao contrário do seed).
 *
 *   ADMIN_EMAIL=... ADMIN_NOME="..." node dist/seed/create-admin.js
 *
 * A senha é gerada aqui e aparece uma única vez na saída. Se o e-mail já
 * existe, não altera nada.
 */
async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const nome = process.env.ADMIN_NOME?.trim();
  if (!email || !nome) {
    console.error("Defina ADMIN_EMAIL e ADMIN_NOME");
    process.exit(2);
  }

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error", "warn"] });
  try {
    const users = app.get(UsersService);
    if (await users.findByEmail(email)) {
      console.log(`Administrador ${email} já existe; nada foi alterado.`);
      return;
    }
    const senha = randomBytes(12).toString("base64url");
    await users.create({ email, senha, nome, role: Role.ADMIN });
    console.log(`Administrador criado: ${email}`);
    console.log(`Senha: ${senha}`);
  } finally {
    // As conexões do RabbitMQ e das filas podem segurar o fechamento: não espera por elas
    await Promise.race([app.close(), new Promise((resolve) => setTimeout(resolve, 5000))]);
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
