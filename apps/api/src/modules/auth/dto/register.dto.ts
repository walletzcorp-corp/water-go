import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsString, MinLength } from "class-validator";

export class RegisterClienteDto {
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
  nome!: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  telefone!: string;
}
