import { toast } from "sonner";

/** Only one at a time: undoing an older change could overwrite a newer one. */
const ID = "undo";

export function showUndo(message: string, undo: () => void): void {
  toast.success(message, { id: ID, duration: 8000, action: { label: "Hoàn tác", onClick: undo } });
}

export function dismissUndo(): void {
  toast.dismiss(ID);
}
