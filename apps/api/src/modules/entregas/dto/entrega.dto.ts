import { ApiProperty } from "@nestjs/swagger";
import { EntregaStatus } from "@watergo/contracts";
import { IsEnum, IsLatitude, IsLongitude, IsOptional, IsString } from "class-validator";

export class CreateEntregaDto {
  @ApiProperty()
  @IsString()
  motoristaId!: string;

  @ApiProperty()
  @IsString()
  caminhaoId!: string;
}

export class TransicaoEntregaDto {
  @ApiProperty({ enum: EntregaStatus })
  @IsEnum(EntregaStatus)
  status!: EntregaStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsLongitude()
  longitude?: number;
}
