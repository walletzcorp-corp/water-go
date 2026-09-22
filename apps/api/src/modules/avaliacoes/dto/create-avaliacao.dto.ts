import { ApiProperty } from "@nestjs/swagger";
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";

export class CreateAvaliacaoDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(5)
  nota!: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  comentario?: string;
}
