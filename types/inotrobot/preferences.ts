export type InotrobotMotionPreference = "full" | "reduced";
export type InotrobotContrastPreference = "standard" | "high";

export interface InotrobotAccessibilitySettings {
  contrast: InotrobotContrastPreference;
  motion: InotrobotMotionPreference;
}
