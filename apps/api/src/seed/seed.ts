import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Logger } from "@nestjs/common";
import { Role, TipoAgua } from "@watergo/contracts";
import { AppModule } from "../app.module";
import { UsersService } from "../modules/users/users.service";
import { ClientesService } from "../modules/clientes/clientes.service";
import { FornecedoresService } from "../modules/fornecedores/fornecedores.service";
import { MotoristasService } from "../modules/motoristas/motoristas.service";
import { CaminhoesService } from "../modules/caminhoes/caminhoes.service";

const logger = new Logger("Seed");

async function seed() {
  if (process.env.NODE_ENV === "production") {
    logger.error("Seed não pode ser executado em ambiente de produção.");
    process.exit(1);
  }

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error", "warn", "log"] });

  const usersService = app.get(UsersService);
  const clientesService = app.get(ClientesService);
  const fornecedoresService = app.get(FornecedoresService);
  const motoristasService = app.get(MotoristasService);
  const caminhoesService = app.get(CaminhoesService);

  try {
    const adminExists = await usersService.findByEmail("admin@watergo.dev");
    if (!adminExists) {
      await usersService.create({
        email: "admin@watergo.dev",
        senha: "Admin@123",
        nome: "Administrador WaterGo",
        role: Role.ADMIN,
      });
      logger.log("Admin criado: admin@watergo.dev / Admin@123");
    } else {
      logger.log("Admin já existe, pulando.");
    }

    const clienteEmailExists = await usersService.findByEmail("cliente@watergo.dev");
    if (!clienteEmailExists) {
      await clientesService.register({
        email: "cliente@watergo.dev",
        senha: "Cliente@123",
        nome: "Cliente Demonstração",
        telefone: "11999990001",
      });
      logger.log("Cliente criado: cliente@watergo.dev / Cliente@123");
    } else {
      logger.log("Cliente já existe, pulando.");
    }

    const fornecedor = await usersService.findByEmail("fornecedor@watergo.dev");
    let fornecedorDoc = fornecedor ? await fornecedoresService.findByUserId(fornecedor._id.toString()) : null;
    if (!fornecedor) {
      fornecedorDoc = await fornecedoresService.create({
        email: "fornecedor@watergo.dev",
        senha: "Fornecedor@123",
        razaoSocial: "Distribuidora de Água WaterGo Ltda",
        cnpj: "12345678000199",
        telefone: "11999990002",
      });
      logger.log("Fornecedor criado: fornecedor@watergo.dev / Fornecedor@123");
    } else {
      logger.log("Fornecedor já existe, pulando.");
    }

    const motoristaEmailExists = await usersService.findByEmail("motorista@watergo.dev");
    let motoristaDoc = motoristaEmailExists
      ? await motoristasService.findByUserId(motoristaEmailExists._id.toString())
      : null;
    if (!motoristaEmailExists && fornecedorDoc) {
      motoristaDoc = await motoristasService.create(fornecedorDoc._id.toString(), {
        email: "motorista@watergo.dev",
        senha: "Motorista@123",
        nome: "Motorista Demonstração",
        telefone: "11999990003",
        cnh: "12345678900",
      });
      logger.log("Motorista criado: motorista@watergo.dev / Motorista@123");
    } else {
      logger.log("Motorista já existe, pulando.");
    }

    if (fornecedorDoc) {
      const caminhoes = await caminhoesService.listByEmpresa(fornecedorDoc._id.toString());
      if (caminhoes.length === 0) {
        const caminhao = await caminhoesService.create(fornecedorDoc._id.toString(), {
          placa: "WTG1A23",
          modelo: "Caminhão Pipa 10.000L",
          capacidadeLitros: 10000,
          tiposAgua: [TipoAgua.POTAVEL, TipoAgua.PISCINA],
        });
        if (motoristaDoc) {
          await caminhoesService.assignMotorista(caminhao._id.toString(), motoristaDoc._id.toString());
        }
        logger.log("Caminhão criado: WTG1A23");
      } else {
        logger.log("Caminhão já existe, pulando.");
      }
    }

    logger.log("Seed concluído com sucesso.");
  } finally {
    await app.close();
  }
}

seed().catch((err) => {
  logger.error("Falha ao executar seed", err);
  process.exit(1);
});
