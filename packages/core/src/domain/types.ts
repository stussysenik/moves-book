import type { ISODate, ISOTimestamp } from "./time";

export type ID = string;

/** The ten honest execution stages. Index is derived from the 0-100 battery. */
export const EXECUTION_STAGES = [
  "Trying it",
  "Getting it",
  "Rough shape",
  "Finding it",
  "Consistent",
  "Clean",
  "Solid",
  "Sharp",
  "Dialed",
  "Owned",
] as const;

export type ExecutionStage = (typeof EXECUTION_STAGES)[number];

export type MoveOrigin = "foundation" | "version" | "creation";
export type Direction = "none" | "left" | "right" | "both" | "front" | "back";

export type MoveCategoryId = ID;

export interface Category {
  id: MoveCategoryId;
  name: string;
  builtin: boolean;
  /** Presentation order in the library. */
  order: number;
}

export interface CustomAttribute {
  id: ID;
  key: string;
  values: string[];
}

export interface Move {
  id: ID;
  name: string;
  categoryId: MoveCategoryId;
  origin: MoveOrigin;
  /** Parent move for lineage tracking (foundation → version → creation). */
  parentId: ID | null;
  direction: Direction;
  /** Stored execution battery, 0-100. Effective level may be lower (see decay). */
  level: number;
  /** 1 = easy to hold, 5 = evaporates without work. */
  difficulty: number;
  attributes: Record<string, string>;
  videoUrl: string | null;
  notes: string;
  totalReps: number;
  createdAt: ISOTimestamp;
  updatedAt: ISOTimestamp;
  lastTrainedAt: ISODate | null;
  archived: boolean;
}

export type SessionKind = "training" | "battle" | "conditioning" | "rest";

export interface DrillDetail {
  type: "drill";
  moveId: ID;
  reps: number;
  target: number | null;
}

export interface TabataDetail {
  type: "tabata";
  rounds: number;
  workSeconds: number;
  restSeconds: number;
  /** Body check captured before the protocol started. */
  bodyCheck: number | null;
}

export interface SparDetail {
  type: "spar";
  mode: "solo" | "duo";
  roundSeconds: number;
  rounds: number;
  partnerId: ID | null;
}

export type RestType = "rest" | "active-recovery" | "injured" | "other";
export type SleepQuality = "poor" | "ok" | "great";

export interface PlainDetail {
  type: "plain";
  /** Training: how it felt on the day. Null when never filled. */
  felt: string | null;
  /** Training and battle: where the session happened. */
  location: string | null;
  /** Battle: the event, e.g. "Outbreak 2026". */
  event: string | null;
  /** Conditioning: the session name. Required there; null elsewhere. */
  sessionName: string | null;
  /** Rest: how the day was spent. */
  restType: RestType | null;
  sleepHours: number | null;
  sleepQuality: SleepQuality | null;
  /** Rest: one line on where it hurts, if anywhere. */
  sore: string | null;
}

export type SessionDetail = DrillDetail | TabataDetail | SparDetail | PlainDetail;

export interface Session {
  id: ID;
  kind: SessionKind;
  date: ISODate;
  createdAt: ISOTimestamp;
  durationMin: number;
  note: string;
  detail: SessionDetail;
  /** Moves touched by this session, in the order they were trained. */
  moveIds: ID[];
}

export interface MoveLogEntry {
  id: ID;
  moveId: ID;
  date: ISODate;
  reps: number;
  note: string;
  createdAt: ISOTimestamp;
}

export interface JournalEntry {
  id: ID;
  moveId: ID;
  body: string;
  createdAt: ISOTimestamp;
}

export interface MoveSet {
  id: ID;
  name: string;
  moveIds: ID[];
  level: number;
  createdAt: ISOTimestamp;
}

export type RoundRole = "flow" | "build" | "hit" | "peak";

export interface RoundItem {
  id: ID;
  moveId: ID;
  role: RoundRole;
  note: string;
}

export interface RoundEntry {
  id: ID;
  items: RoundItem[];
}

export interface BattleRound {
  id: ID;
  name: string;
  entries: RoundEntry[];
}

export interface BattlePlan {
  id: ID;
  name: string;
  rounds: BattleRound[];
  updatedAt: ISOTimestamp;
}

export interface Battle {
  id: ID;
  name: string;
  date: ISODate;
  location: string;
  planId: ID | null;
  tasks: { id: ID; label: string; date: ISODate; done: boolean }[];
}

export type PersonRole = "rival" | "sparring" | "crew";

export interface Person {
  id: ID;
  name: string;
  role: PersonRole;
  note: string;
  signatureMoveIds: ID[];
  gamePlan: string;
  createdAt: ISOTimestamp;
}

export interface Habit {
  id: ID;
  name: string;
  /** How many days per week the user wants it. Honest, not gamified. */
  perWeek: number;
  checkins: ISODate[];
}

export interface Goal {
  id: ID;
  title: string;
  target: number;
  progress: number;
  dueDate: ISODate | null;
}

export interface Injury {
  id: ID;
  label: string;
  startedAt: ISODate;
  archivedAt: ISODate | null;
  note: string;
}

export interface Note {
  id: ID;
  body: string;
  date: ISODate;
  createdAt: ISOTimestamp;
  pinned: boolean;
}

export type StanceKey = "foundation" | "originality" | "dynamics" | "execution" | "cypher";

export interface StanceCheck {
  id: ID;
  createdAt: ISOTimestamp;
  scores: Record<StanceKey, number>;
  note: string;
}

export interface Profile {
  displayName: string;
  birthDate: ISODate | null;
  startedAt: ISODate;
  locale: string;
}

export type ThemeMode = "system" | "dark" | "light";

export interface Settings {
  themeMode: ThemeMode;
  haptics: boolean;
  reminders: boolean;
  trustModeDefault: boolean;
  reduceMotion: boolean | null;
  /** Once true, the entry point never sends the user back through onboarding. */
  onboarded: boolean;
}

/** Everything the app persists. Server state is a projection of this + the outbox. */
export interface Book {
  schemaVersion: number;
  profile: Profile;
  settings: Settings;
  categories: Category[];
  moves: Move[];
  sets: MoveSet[];
  sessions: Session[];
  moveLogs: MoveLogEntry[];
  journal: JournalEntry[];
  plans: BattlePlan[];
  battles: Battle[];
  people: Person[];
  habits: Habit[];
  goals: Goal[];
  injuries: Injury[];
  notes: Note[];
  stances: StanceCheck[];
  updatedAt: ISOTimestamp;
}
