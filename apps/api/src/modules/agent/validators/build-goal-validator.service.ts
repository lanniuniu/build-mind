import { Injectable } from '@nestjs/common';

import { EffectDefinitionsService } from '@/src/modules/effect-definitions/effect-definitions.service.js';

import type { BuildGoal } from '../types/build-goal.types.js';

export interface BuildGoalEffectValidation {
  valid: string[];
  invalid: string[];
  unresolved: string[];
}

export interface ValidatedBuildGoal {
  goal: BuildGoal;
  effectValidation: BuildGoalEffectValidation;
}

@Injectable()
export class BuildGoalValidatorService {
  constructor(
    private readonly effectDefinitionsService: EffectDefinitionsService,
  ) {}

  async validate(
    gameId: string,
    gameVersionId: string,
    goal: BuildGoal,
  ): Promise<ValidatedBuildGoal> {
    const effectCodes = [
      ...new Set(goal.priorities.map((item) => item.effectCode)),
    ];

    if (effectCodes.length === 0) {
      return {
        goal,
        effectValidation: {
          valid: [],
          invalid: [],
          unresolved: [],
        },
      };
    }

    const definitions = await this.effectDefinitionsService.findByCodes(
      gameId,
      gameVersionId,
      effectCodes,
    );

    const existingCodes = new Set(definitions.map((item) => item.code));

    const valid: string[] = [];
    const invalid: string[] = [];

    for (const code of effectCodes) {
      if (existingCodes.has(code)) {
        valid.push(code);
      } else {
        invalid.push(code);
      }
    }

    return {
      goal,
      effectValidation: {
        valid,
        invalid,
        unresolved: [...goal.unresolved],
      },
    };
  }
}
