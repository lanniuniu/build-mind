export interface AgentToolSuccess<T> {
  success: true;
  data: T;
}

export interface AgentToolFailure {
  success: false;
  data: null;
  error: {
    code: string;
    message: string;
  };
}

export type AgentToolResult<T> = AgentToolSuccess<T> | AgentToolFailure;
