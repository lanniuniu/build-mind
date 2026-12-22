import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class GenerateTextDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  @Matches(/\S/, { message: 'prompt 不能全为空白字符' })
  prompt!: string;
}
