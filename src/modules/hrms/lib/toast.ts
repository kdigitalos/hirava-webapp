import { toast as sonnerToast } from "sonner";

type SonnerToast = typeof sonnerToast;

const toast = Object.assign(
  (...args: Parameters<SonnerToast>) => sonnerToast(...args),
  sonnerToast,
  {
    success: (message?: unknown, ...args: unknown[]) =>
      sonnerToast.success(
        typeof message === "string" && message.trim().length > 0
          ? message
          : "Successfully",
        ...(args as []),
      ),
    error: (message?: unknown, ...args: unknown[]) =>
      sonnerToast.error(
        typeof message === "string" && message.trim().length > 0
          ? message
          : "Something went wrong",
        ...(args as []),
      ),
    promise: <T>(
      promise: Promise<T> | (() => Promise<T>),
      data?: Record<string, unknown>,
    ) =>
      sonnerToast.promise(promise, {
        ...(data ?? {}),
        success: (data?.success as string) ?? "Successfully",
        error: (data?.error as string) ?? "Something went wrong",
      }),
  },
);

export { toast };
