import { ApiProperty } from "@nestjs/swagger";
import { TipoAgua } from "@watergo/contracts";
import { IsEnum, IsInt, IsISO8601, IsOptional, IsPositive, IsString, MaxLength } from "class-validator";

export class CreatePedidoDto {
  @ApiProperty()
  @IsString()
  enderecoId!: string;

  @ApiProperty({ enum: TipoAgua })
  @IsEnum(TipoAgua)
  tipoAgua!: TipoAgua;

  @ApiProperty()
  @IsInt()
  @IsPositive()
  quantidadeLitros!: number;

  @ApiProperty()
  @IsISO8601()
  dataEntrega!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observacoes?: string;
}
