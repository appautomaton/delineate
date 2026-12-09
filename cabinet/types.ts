export type Medium = "paper" | "hardware" | "optics" | "typography" | "atmosphere";
export type SpanPreset = "wide" | "tall" | "square" | "feature";
export type LightMode = "day" | "night";

export const MEDIUM_LABELS: Record<Medium, string> = {
  paper: "Paper",
  hardware: "Hardware",
  optics: "Optics",
  typography: "Typography",
  atmosphere: "Atmosphere",
};

export interface SoundBus {
  isEnabled(): boolean;
  setEnabled(on: boolean): Promise<void>;
  playChime(): void;
  playTick(pitch?: number, gain?: number): void;
  playFlap(): void;
  playPaper(intensity?: number): void;
  setRadio(active: boolean, staticLevel: number, stationIndex: number, clarity: number): void;
  stopRadio(): void;
}

export interface SpecimenContext {
  width: number;
  height: number;
  light: LightMode;
  focused: boolean;
  compact?: boolean;
  reducedMotion: boolean;
  soundEnabled: () => boolean;
  audio: SoundBus;
  wake: () => void;
}

export interface SpecimenInstance {
  step?: (dt: number, elapsed: number) => boolean;
  resize?: (width: number, height: number) => void;
  setLight?: (light: LightMode) => void;
  destroy: () => void;
}

export interface SpecimenSpec {
  slug: string;
  index: string;
  title: string;
  subtitle: string;
  medium: Medium;
  span: SpanPreset;
  hint: string;
  fps?: 24 | 60;
  mount(host: HTMLElement, ctx: SpecimenContext): SpecimenInstance;
}
