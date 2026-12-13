import { BuildSnapshot } from './build-snapshot.type.js';

export interface BuildRevisionDiff {
  from: {
    id: string;
    revision: number;
  };
  to: {
    id: string;
    revision: number;
  };

  basic: {
    name?: {
      before: string;
      after: string;
    };
    description?: {
      before: string | null;
      after: string | null;
    };
    status?: {
      before: string;
      after: string;
    };
  };

  equipments: {
    added: BuildSnapshot['equipments'];
    removed: BuildSnapshot['equipments'];
    changed: {
      slot: string;
      slotIndex: number;
      before: BuildSnapshot['equipments'][number];
      after: BuildSnapshot['equipments'][number];
    }[];
  };

  skills: {
    added: BuildSnapshot['skills'];
    removed: BuildSnapshot['skills'];
    changed: {
      skillId: string;
      before: number;
      after: number;
    }[];
  };

  summary: {
    totalChanges: number;
    equipmentChanges: number;
    skillChanges: number;
    basicChanges: number;
  };
}