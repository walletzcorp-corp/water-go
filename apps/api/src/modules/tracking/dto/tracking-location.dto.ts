import { ApiProperty } from "@nestjs/swagger";
import { IsIn, IsISO8601, IsLatitude, IsLongitude, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class TrackingLocationDto {
  @ApiProperty()
  @IsString()
  entregaId!: string;

  @ApiProperty()
  @IsLatitude()
  latitude!: number;

  @ApiProperty()
  @IsLongitude()
  longitude!: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  accuracy?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  altitude?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  speed?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  heading?: number;

  @ApiProperty()
  @IsISO8601()
  timestamp!: string;

  @ApiProperty({ required: false, enum: ["gps", "network", "queued"] })
  @IsOptional()
  @IsIn(["gps", "network", "queued"])
  source?: string;
}
