import { ApiProperty } from "@nestjs/swagger";
import { TipoAgua } from "@watergo/contracts";
import { ArrayMinSize, IsArray, IsEnum, IsInt, IsPositive, IsString, MinLength } from "class-validator";

export class CreateCaminhaoDto {
  @ApiProperty()
  @IsString()
  @MinLength(7)
  placa!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  modelo!: string;

  @ApiProperty()
  @IsInt()
  @IsPositive()
  capacidadeLitros!: number;

  @ApiProperty({ enum: TipoAgua, isArray: true })
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(TipoAgua, { each: true })
  tiposAgua!: TipoAgua[];
}
