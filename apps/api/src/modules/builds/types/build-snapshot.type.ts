import { BuildStatus, EquipmentSlot } from '@/src/generated/prisma/enums.js';

export interface BuildSnapshot {
  name: string;
  description: string | null;
  status: BuildStatus;

  equipments: {
    equipmentId: string;
    slot: EquipmentSlot;
    slotIndex: number;
  }[];

  skills: {
    skillId: string;
    level: number;
  }[];
}