import { IsInt, IsString, Min } from 'class-validator';

export class CreateSkillPrerequisiteDto {
  @IsString()
  prerequisiteSkillId: string;

  @IsInt()
  @Min(1)
  requiredLevel: number = 1;
}