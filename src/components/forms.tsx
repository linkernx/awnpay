"use client";

import {
  createContext,
  startTransition,
  useActionState,
  useContext,
  useEffect,
  useRef,
  type FormEvent,
  type ReactNode,
} from "react";
import { useFormStatus } from "react-dom";
import type { FormAction, FormState } from "@/lib/form-state";

const PendingContext = createContext(false);
const initialState: FormState = {};

/**
 * Form bound to a server action with inline success / error feedback.
 * Field values are kept on validation errors (no automatic reset) and
 * optionally cleared after a successful submit.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
}: {
  action: FormAction;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, dispatch, pending] = useActionState(action, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state.ok) formRef.current?.reset();
  }, [state, resetOnSuccess]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => dispatch(formData));
  }

  return (
    <PendingContext.Provider value={pending}>
      <form ref={formRef} onSubmit={handleSubmit} className={className}>
        {state.error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {state.error}
          </div>
        ) : null}
        {state.ok && state.message ? (
          <div role="status" className="rounded-xl border border-awn-200 bg-awn-50 px-3.5 py-2.5 text-sm text-awn-800">
            {state.message}
          </div>
        ) : null}
        {children}
      </form>
    </PendingContext.Provider>
  );
}

type ServerFormAction = (formData: FormData) => void | Promise<void>;

export function SubmitButton({
  children,
  className = "btn btn-primary",
  pendingLabel,
  formAction,
}: {
  children: ReactNode;
  className?: string;
  pendingLabel?: string;
  formAction?: ServerFormAction;
}) {
  const contextPending = useContext(PendingContext);
  const { pending: formPending } = useFormStatus();
  const pending = contextPending || formPending;
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending} formAction={formAction}>
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}

export function ConfirmButton({
  message,
  children,
  className = "btn btn-sm btn-danger",
  formAction,
}: {
  message: string;
  children: ReactNode;
  className?: string;
  formAction?: ServerFormAction;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      formAction={formAction}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
