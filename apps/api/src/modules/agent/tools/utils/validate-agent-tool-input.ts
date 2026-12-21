import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

export async function validateAgentToolInput<T extends object>(
  input: unknown,
  dtoClass: new () => T,
): Promise<T> {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new BadRequestException('Agent Tool 参数必须是对象');
  }

  const instance = plainToInstance(dtoClass, input);

  const errors = await validate(instance, {
    whitelist: true,
    forbidNonWhitelisted: true,
    forbidUnknownValues: true,
  });

  if (errors.length > 0) {
    throw new BadRequestException({
      message: 'Agent Tool 参数校验失败',
      errors: errors.map((error) => ({
        property: error.property,
        constraints: error.constraints,
      })),
    });
  }

  return instance;
}
