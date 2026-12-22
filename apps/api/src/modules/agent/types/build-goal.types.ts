import type { z } from 'zod';

import type { buildGoalSchema } from '../schemas/build-goal.schema.js';

export type BuildGoal = z.infer<typeof buildGoalSchema>;
