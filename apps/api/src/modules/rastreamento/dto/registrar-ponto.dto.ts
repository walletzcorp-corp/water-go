import { ApiProperty } from "@nestjs/swagger";
import { IsISO8601, IsLatitude, IsLongitude, IsNumber, IsOptional, Min } from "class-validator";

export class RegistrarPontoDto {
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
  velocidade?: number;

  @ApiProperty({ required: false, description: "Precisão do GPS em metros" })
  @IsOptional()
  @IsNumber()
  @Min(0)
  accuracy?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  altitude?: number;

  @ApiProperty({ required: false, description: "Direção em graus (0-360)" })
  @IsOptional()
  @IsNumber()
  heading?: number;

  @ApiProperty()
  @IsISO8601()
  timestamp!: string;
}
