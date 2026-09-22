import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsString, MinLength } from "class-validator";

export class CreateFornecedorDto {
  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiProperty()
  @IsString()
  @MinLength(6)
  senha!: string;

  @ApiProperty()
  @IsString()
  @MinLength(3)
  razaoSocial!: string;

  @ApiProperty()
  @IsString()
  @MinLength(11)
  cnpj!: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  telefone!: string;
}
