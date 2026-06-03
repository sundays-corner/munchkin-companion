import { IsString, IsNumber, IsIn, IsOptional, Min, Max } from 'class-validator';

export class UpdatePlayerDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() avatar_url?: string;
  @IsOptional() @IsIn(['M', 'F']) gender?: 'M' | 'F';
  @IsOptional() @IsNumber() @Min(1) @Max(10) level?: number;
  @IsOptional() @IsString() class_name?: string;
  @IsOptional() @IsString() race?: string;
  @IsOptional() @IsNumber() equipment_bonus?: number;
  @IsOptional() @IsNumber() temp_bonus?: number;
  @IsOptional() @IsNumber() special_modifiers?: number;
}
