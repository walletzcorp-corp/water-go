import { ApiProperty } from "@nestjs/swagger";
import { IsLatitude, IsLongitude, IsOptional, IsString, MinLength } from "class-validator";

export class CreateAssinaturaDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  clienteNome!: string;

  @ApiProperty({ description: "Imagem PNG em base64 (data URI) do canvas de assinatura" })
  @IsString()
  @MinLength(50)
  imagemBase64!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsLongitude()
  longitude?: number;
}
