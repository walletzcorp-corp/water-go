import { ApiProperty } from "@nestjs/swagger";
import { IsLatitude, IsLongitude, IsOptional, IsString, Length, MinLength } from "class-validator";

export class CreateEnderecoDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  label!: string;

  @ApiProperty()
  @IsString()
  @MinLength(3)
  logradouro!: string;

  @ApiProperty()
  @IsString()
  numero!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  complemento?: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  bairro!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  cidade!: string;

  @ApiProperty()
  @IsString()
  @Length(2, 2)
  estado!: string;

  @ApiProperty()
  @IsString()
  cep!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsLongitude()
  longitude?: number;
}
