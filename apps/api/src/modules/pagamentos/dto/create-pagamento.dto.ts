import { ApiProperty } from "@nestjs/swagger";
import { PagamentoMetodo } from "@watergo/contracts";
import { IsEnum } from "class-validator";

export class CreatePagamentoDto {
  @ApiProperty({ enum: PagamentoMetodo })
  @IsEnum(PagamentoMetodo)
  metodo!: PagamentoMetodo;
}
