import { ApiProperty } from "@nestjs/swagger";
import { OcorrenciaTipo } from "@watergo/contracts";
import { IsEnum, IsLatitude, IsLongitude, IsOptional, IsString, MaxLength } from "class-validator";

export class CreateOcorrenciaDto {
  @ApiProperty({ enum: OcorrenciaTipo })
  @IsEnum(OcorrenciaTipo)
  tipo!: OcorrenciaTipo;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descricao?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsLongitude()
  longitude?: number;
}
