export type FeatureGroup = "home" | "vocab" | "battle" | "reflect" | "train" | "everywhere";

export interface FeatureDef {
  id: string;
  title: string;
  description: string;
  group: FeatureGroup;
  /** Route the app opens, when the feature has a dedicated surface. */
  route: string | null;
  /** Keywords used by search and by the agent catalog. */
  keywords: string[];
}

/**
 * Only features with a reachable route live here. Search and the agent catalog
 * read this list, so a result can never point at a surface this build lacks.
 */
export const FEATURES: readonly FeatureDef[] = [
  {
    id: "home-diary",
    title: "Home diary + week strip",
    description: "Your whole training life on one day view.",
    group: "home",
    route: "/",
    keywords: ["home", "diary", "calendar", "week"],
  },
  {
    id: "log-today",
    title: "Log Today",
    description: "Training, battle, conditioning or rest — logged in seconds.",
    group: "home",
    route: "/log/training",
    keywords: ["log", "session", "training", "rest", "conditioning"],
  },
  {
    id: "notes",
    title: "Notes",
    description: "Capture every thought and idea in one place.",
    group: "home",
    route: "/book?panel=notes",
    keywords: ["note", "idea", "journal"],
  },
  {
    id: "goals",
    title: "Goals & Targets",
    description: "Set the aim, track the journey, hit it.",
    group: "home",
    route: "/book?panel=goals",
    keywords: ["goal", "target", "aim"],
  },
  {
    id: "habits",
    title: "Habits",
    description: "The boring stuff that keeps you dancing, tracked your way.",
    group: "home",
    route: "/book?panel=habits",
    keywords: ["habit", "routine", "consistency"],
  },
  {
    id: "injuries",
    title: "Injury tracking",
    description: "Active-injury banner until you archive it.",
    group: "home",
    route: "/book?panel=injuries",
    keywords: ["injury", "pain", "recovery"],
  },
  {
    id: "library",
    title: "Move Library",
    description: "Every move you know, named, filed, findable.",
    group: "vocab",
    route: "/moves",
    keywords: ["moves", "library", "vocabulary"],
  },
  {
    id: "execution",
    title: "Execution level",
    description: "From Trying it to Owned, tracked honestly — and it decays.",
    group: "vocab",
    route: "/moves",
    keywords: ["level", "execution", "decay", "stages"],
  },
  {
    id: "origins",
    title: "Origin + lineage",
    description: "Foundational, your version or your creation — with a tree view.",
    group: "vocab",
    route: "/moves",
    keywords: ["origin", "lineage", "tree", "creation", "version"],
  },
  {
    id: "sets",
    title: "Sets",
    description: "Group moves the way you actually train them.",
    group: "vocab",
    route: "/moves?tab=sets",
    keywords: ["set", "combo", "group"],
  },
  {
    id: "gap",
    title: "GAP",
    description: "The invisible function tracking what you haven't trained in a while.",
    group: "vocab",
    route: "/book?panel=gap",
    keywords: ["gap", "stale", "neglect", "decay"],
  },
  {
    id: "links",
    title: "Links",
    description: "See what's connected, what isn't, and save the transitions you create.",
    group: "vocab",
    route: "/moves?tab=links",
    keywords: ["link", "transition", "connection"],
  },
  {
    id: "battle-plan",
    title: "Battle Plan",
    description: "Everything you've got, round by round, prelims to finals.",
    group: "battle",
    route: "/battle",
    keywords: ["battle", "plan", "rounds", "prelims", "final"],
  },
  {
    id: "round-arc",
    title: "Round Arc",
    description: "Shape your round's tension: flow, build, hit, peak.",
    group: "battle",
    route: "/battle",
    keywords: ["arc", "tension", "peak", "flow", "build"],
  },
  {
    id: "battle-prep",
    title: "Battle Prep",
    description: "Count the trainings left before the battle — and plan them strategically.",
    group: "battle",
    route: "/battle?tab=prep",
    keywords: ["prep", "battle", "countdown", "task"],
  },
  {
    id: "freestyle",
    title: "Freestyle + Trust Mode",
    description: "Tick your list off round by round, or hide it and trust your body.",
    group: "battle",
    route: "/battle?tab=freestyle",
    keywords: ["freestyle", "trust", "round"],
  },
  {
    id: "rivals",
    title: "Rivals & breakers",
    description: "Dossiers on the dancers you want to face, spar with and rep with.",
    group: "battle",
    route: "/battle?tab=people",
    keywords: ["rival", "breaker", "crew", "sparring", "dossier"],
  },
  {
    id: "reports",
    title: "Reports",
    description: "Month, week and day stats — plus a written monthly narrative.",
    group: "reflect",
    route: "/reports",
    keywords: ["report", "stats", "month", "narrative"],
  },
  {
    id: "milestones",
    title: "Milestones",
    description: "No cheerleading. Honest achievements, dated to the day they happened.",
    group: "reflect",
    route: "/book?panel=milestones",
    keywords: ["milestone", "achievement", "dated"],
  },
  {
    id: "stance",
    title: "My Stance",
    description: "A radar of your breaking identity across five perspectives.",
    group: "reflect",
    route: "/stance",
    keywords: ["stance", "radar", "our system", "foundation", "originality", "dynamics"],
  },
  {
    id: "history",
    title: "History",
    description: "Archived injuries, goals and notes — restorable.",
    group: "reflect",
    route: "/book?panel=history",
    keywords: ["archive", "history", "restore"],
  },
  {
    id: "sessions",
    title: "Sessions",
    description: "Every spar, drill and tabata in one list.",
    group: "reflect",
    route: "/book?panel=sessions",
    keywords: ["session", "spar", "drill", "tabata"],
  },
  {
    id: "drill",
    title: "Drill",
    description: "Reps counted, dated and remembered per move.",
    group: "train",
    route: "/log/drill",
    keywords: ["drill", "reps", "count"],
  },
  {
    id: "tabata",
    title: "Tabata",
    description: "Interval protocol with a body-check snapshot.",
    group: "train",
    route: "/log/tabata",
    keywords: ["tabata", "interval", "timer", "conditioning"],
  },
  {
    id: "spar",
    title: "Spar",
    description: "Adaptive solo rounds, or 1v1 with a mate.",
    group: "train",
    route: "/log/spar",
    keywords: ["spar", "rounds", "partner"],
  },
  {
    id: "search",
    title: "Global search + TextStream",
    description: "Every move, set, session — and every word you ever wrote.",
    group: "everywhere",
    route: "/search",
    keywords: ["search", "textstream", "find"],
  },
  {
    id: "themes",
    title: "Themes",
    description: "Light, dark or system, with one accent slot.",
    group: "everywhere",
    route: "/settings",
    keywords: ["theme", "dark", "light", "accent", "zoom"],
  },
  {
    id: "backup",
    title: "Backup & data export",
    description: "One JSON file with your whole book, from settings.",
    group: "everywhere",
    route: "/settings",
    keywords: ["backup", "export", "import", "json"],
  },
  {
    id: "offline",
    title: "Offline-first",
    description: "Basement with no signal? The book still works.",
    group: "everywhere",
    route: "/settings",
    keywords: ["offline", "sync", "local"],
  },
];

export const FEATURES_BY_GROUP: Record<FeatureGroup, FeatureDef[]> = {
  home: FEATURES.filter((feature) => feature.group === "home"),
  vocab: FEATURES.filter((feature) => feature.group === "vocab"),
  battle: FEATURES.filter((feature) => feature.group === "battle"),
  reflect: FEATURES.filter((feature) => feature.group === "reflect"),
  train: FEATURES.filter((feature) => feature.group === "train"),
  everywhere: FEATURES.filter((feature) => feature.group === "everywhere"),
};

export function featureById(id: string): FeatureDef | undefined {
  return FEATURES.find((feature) => feature.id === id);
}

