// Shared types for FirstLine. Pure data only: no React, no network.

export type Role = "student" | "professional" | "hobbyist" | "entrepreneur" | "switcher" | "other";

export type Experience = "never" | "tried" | "comfortable";

export type Interest =
  | "ai_ml"
  | "game"
  | "web"
  | "cyber"
  | "robotics"
  | "software"
  | "data"
  | "competitive"
  | "embedded"
  | "explore"
  | "other";

export type Goal = "career" | "academics" | "entrepreneurship" | "curiosity" | "unsure";

export type Hours = "under2" | "2to5" | "5to10" | "10plus";

export type Style = "videos" | "reading" | "building" | "mixed";

export type Device = "computer" | "phone" | "both";

export type Budget = "free" | "small" | "flexible";

export type Language = "english" | "other";

/** Everything FirstLine learns about a person. Every field is optional until asked. */
export interface LearnerProfile {
  role?: Role;
  background?: string;
  experience?: Experience;
  interest?: Interest;
  goal?: Goal;
  idea?: string;
  hours?: Hours;
  style?: Style;
  device?: Device;
  budget?: Budget;
  language?: Language;
}

/** The languages and stacks FirstLine can recommend. */
export type TrackId = "python" | "javascript" | "cpp" | "csharp" | "c" | "sql";

export type ActivityKind = "Learn" | "Practice" | "Build" | "Review";

export interface RecommendationAlternative {
  id: TrackId;
  reason: string;
  tradeOff: string;
}

export interface Recommendation {
  mode: "direct" | "explore";
  interest: Interest;
  primary: TrackId;
  reasons: string[];
  alternatives: RecommendationAlternative[];
}
