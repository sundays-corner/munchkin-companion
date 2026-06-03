import { IsString, IsIn, IsBoolean, IsOptional } from 'class-validator';

export class CreateGameDto {
  @IsOptional() @IsBoolean() hostOnly?: boolean;
  @IsOptional() @IsString() playerName?: string;
  @IsOptional() @IsString() avatarUrl?: string;
  @IsOptional() @IsIn(['M', 'F']) gender?: 'M' | 'F';
}
