import type { Brief, Profile, Proposal } from "../types";

const PROFILE_KEY = "quotecraft.profile";
const DRAFT_KEY = "quotecraft.draft";

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode, quota) – the app still works without it */
  }
}

export const loadProfile = () => read<Profile>(PROFILE_KEY);
export const saveProfile = (p: Profile) => write(PROFILE_KEY, p);

export interface Draft {
  brief: Brief;
  proposal: Proposal | null;
  step: "brief" | "proposal";
}
export const loadDraft = () => read<Draft>(DRAFT_KEY);
export const saveDraft = (d: Draft) => write(DRAFT_KEY, d);
