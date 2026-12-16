export class ImportEquipmentErrorDto {
  index!: number;

  name!: string;

  reason!: string;
}

export class ImportEquipmentPreviewDto {
  total!: number;

  created!: number;

  skipped!: number;

  failed!: number;

  errors!: ImportEquipmentErrorDto[];
}
