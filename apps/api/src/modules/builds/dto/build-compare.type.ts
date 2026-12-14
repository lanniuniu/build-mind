import { BuildSnapshot } from '../types/build-snapshot.type.js';

export interface BuildCompareDiff {
  source: {
    id: string;
    name: string;
    status: string;
    gameVersionId: string;
  };

  target: {
    id: string;
    name: string;
    status: string;
    gameVersionId: string;
  };

  basic: {
    name?: { before: string; after: string };
    description?: { before: string | null; after: string | null };
    status?: { before: string; after: string };
  };

  equipments: {
    added: unknown[];
    removed: unknown[];
    changed: {
      slot: string;
      slotIndex: number;
      before: unknown;
      after: unknown;
    }[];
  };

  skills: {
    added: unknown[];
    removed: unknown[];
    changed: {
      skillId: string;
      skillName: string;
      before: number;
      after: number;
    }[];
  };

  sets: {
    source: unknown[];
    target: unknown[];
    changed: {
      setId: string;
      setName: string;
      sourceCount: number;
      targetCount: number;
      bonusChanges: {
        requiredCount: number;
        activeBefore: boolean;
        activeAfter: boolean;
      }[];
    }[];
  };

  summary: {
    totalChanges: number;
    basicChanges: number;
    equipmentChanges: number;
    skillChanges: number;
    setChanges: number;
  };
}