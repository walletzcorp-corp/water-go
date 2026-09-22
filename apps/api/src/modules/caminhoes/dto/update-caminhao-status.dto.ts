import { ApiProperty } from "@nestjs/swagger";
import { CaminhaoStatus } from "@watergo/contracts";
import { IsEnum, IsOptional, IsString } from "class-validator";

export class UpdateCaminhaoStatusDto {
  @ApiProperty({ enum: CaminhaoStatus })
  @IsEnum(CaminhaoStatus)
  status!: CaminhaoStatus;
}

export class AssignMotoristaDto {
  @ApiProperty()
  @IsOptional()
  @IsString()
  motoristaId?: string | null;
}
