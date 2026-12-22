import type { SetBuildEquipmentsDto } from '../dto/set-build-equipments.dto.js';

export interface BuildCandidate {
  candidateId: string;
  gameVersionId: string;
  equipments: SetBuildEquipmentsDto['equipments'];
}
