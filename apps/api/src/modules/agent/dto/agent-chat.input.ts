import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class AgentChatInput {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  @Matches(/\S/, {
    message: 'message 不能全为空白字符',
  })
  message!: string;
}
