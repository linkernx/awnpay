export type FormState = {
  ok?: boolean;
  error?: string;
  message?: string;
  /** Timestamp of the last successful submit (lets forms reset on success). */
  at?: number;
};

export type FormAction = (prev: FormState, formData: FormData) => Promise<FormState>;
