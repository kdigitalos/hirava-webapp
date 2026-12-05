import { create } from "zustand";

export type HeaderPanel =
  | "search"
  | "notifications"
  | "messages"
  | "metaChat"
  | "theme";

type HeaderPanelState = {
  active: HeaderPanel | null;
  open: (panel: HeaderPanel) => void;
  close: () => void;
  toggle: (panel: HeaderPanel) => void;
};

export const useHeaderPanel = create<HeaderPanelState>((set, get) => ({
  active: null,
  open: (panel) => set({ active: panel }),
  close: () => set({ active: null }),
  toggle: (panel) =>
    set({ active: get().active === panel ? null : panel }),
}));

export function useSearchModal() {
  const active = useHeaderPanel((s) => s.active);
  const open = useHeaderPanel((s) => s.open);
  const close = useHeaderPanel((s) => s.close);

  return {
    open: active === "search",
    openSearch: () => open("search"),
    closeSearch: close,
  };
}
