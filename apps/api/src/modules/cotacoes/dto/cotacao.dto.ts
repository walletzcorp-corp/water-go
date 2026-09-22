import { ApiProperty } from "@nestjs/swagger";
import { IsISO8601, IsOptional, IsPositive, IsString, MaxLength, Min } from "class-validator";

export class CreateCotacaoDto {
  @ApiProperty()
  @IsPositive()
  preco!: number;

  @ApiProperty()
  @IsISO8601()
  previsaoEntrega!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  mensagem?: string;
}

export class UpdateCotacaoDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @Min(0.01)
  preco?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsISO8601()
  previsaoEntrega?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  mensagem?: string;
}
