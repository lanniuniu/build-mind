export type ValidationSeverity = 'error' | 'warning';

export interface BuildValidationIssue {
  code: string;
  severity: ValidationSeverity;
  message: string;
  path?: string;
}

export interface BuildValidationResult {
  valid: boolean;
  totalIssues: number;
  errorCount: number;
  warningCount: number;
  issues: BuildValidationIssue[];
}