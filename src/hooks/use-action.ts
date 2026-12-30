"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { errorMessage } from "@/components/shared/error-message";
import type { ActionResult } from "@/lib/domain";

/** Runs a server action with a pending state and a toast for the result, if it has a text. */
export function useAction(): {
  isPending: boolean;
  run: (
    action: () => Promise<ActionResult>,
    success: string | null,
    onSuccess?: () => void,
  ) => void;
} {
  const [isPending, startTransition] = useTransition();
  return {
    isPending,
    run: (action, success, onSuccess) => {
      startTransition(async () => {
        try {
          const result = await action();
          if (result.ok) {
            if (success !== null) toast.success(success);
            onSuccess?.();
          } else {
            toast.error(errorMessage(result.error.code));
          }
        } catch {
          // The request never reached the server, usually because the phone is offline.
          toast.error(errorMessage("unexpected"));
        }
      });
    },
  };
}
