import { useEffect, useRef } from "react";

export function useDialog(onDismiss: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function close() {
    const dialog = ref.current;
    if (!dialog || dialog.inert) return;
    dialog.inert = true;
    // Keep the native modal and its backdrop together until the exit finishes.
    const animations = dialog.getAnimations?.() ?? [];
    if (animations.length) {
      await Promise.allSettled(
        animations.map((animation) => animation.finished),
      );
    }
    if (ref.current === dialog) onDismiss();
  }
  return { ref, close };
}
