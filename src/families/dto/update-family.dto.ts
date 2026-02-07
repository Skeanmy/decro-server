import { IsString, IsNumber, IsOptional, IsArray, Min, IsIn } from 'class-validator';
import { HOUSE_TYPE_VALUES } from './create-family.dto';

export class UpdateFamilyDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  @IsIn(HOUSE_TYPE_VALUES)
  houseType?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  area?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  budget?: number;

  @IsOptional()
  @IsArray()
  members?: Array<{ userId: string; nickname?: string; avatar?: string; isAdmin: boolean }>;
}
