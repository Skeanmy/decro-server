import { IsString, IsNumber, IsOptional, Min, IsIn } from 'class-validator';

/** 房屋类型枚举值，与前端 constants/houseTypes 一致 */
export const HOUSE_TYPE_VALUES = ['new_rough', 'second_hand', 'refined', 'partial'] as const;

export class CreateFamilyDto {
  @IsString()
  name: string;

  @IsString()
  @IsIn(HOUSE_TYPE_VALUES)
  houseType: string;

  @IsNumber()
  @Min(1)
  area: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  budget?: number;
}
