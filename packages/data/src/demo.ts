import {
  addDays,
  createId,
  stableId,
  today,
  type Book,
  type BattlePlan,
  type Move,
  type RoundRole,
  type SessionKind,
  type StanceKey,
} from "@movesbook/core";
import { createEmptyBook } from "./schema";

/**
 * The product ships with an empty book on purpose ("no seed content").
 * This sample exists only to make the demo/reviewer path legible, and it is
 * loaded explicitly from Settings — never on first launch.
 */
export function createDemoBook(now: Date = new Date()): Book {
  const book = createEmptyBook(now);
  const t = today(now);
  const at = now.toISOString();
  const cat = (key: string) => stableId("cat", key);

  const catalogue: Array<[string, string, Move["origin"], number, number, number]> = [
    // name, category, origin, level, difficulty, daysSinceTrained
    ["Indian Step", "toprock", "foundation", 88, 2, 2],
    ["Bronx Step", "toprock", "foundation", 74, 2, 6],
    ["Kick Step", "toprock", "version", 66, 2, 12],
    ["Crossover Rock", "toprock", "creation", 51, 2, 9],
    ["Six-Step", "footwork", "foundation", 92, 3, 1],
    ["CC", "footwork", "foundation", 81, 3, 3],
    ["Three-Step", "footwork", "version", 70, 3, 5],
    ["Baby Swipe", "footwork", "foundation", 63, 4, 14],
    ["Kick-Outs", "footwork", "version", 58, 3, 21],
    ["Knee Rock", "footwork", "creation", 44, 3, 18],
    ["Windmill", "power", "foundation", 78, 5, 4],
    ["Flare", "power", "foundation", 64, 5, 16],
    ["Airchair", "power", "version", 55, 5, 25],
    ["Swipes", "power", "foundation", 86, 4, 2],
    ["Headspin", "power", "version", 31, 5, 40],
    ["Baby Freeze", "freezes", "foundation", 83, 4, 5],
    ["Chair Freeze", "freezes", "foundation", 67, 4, 13],
    ["Airplane", "freezes", "version", 54, 4, 30],
    ["L-Kick Freeze", "freezes", "creation", 39, 4, 22],
    ["Coin Drop", "drops", "foundation", 72, 3, 8],
    ["Knee Drop", "drops", "foundation", 61, 3, 11],
  ];

  const moves: Move[] = catalogue.map(([name, categoryKey, origin, level, difficulty, ago], index) => ({
    id: `demo-move-${index}`,
    name,
    categoryId: cat(categoryKey),
    origin,
    parentId: origin === "creation" ? `demo-move-${Math.max(0, index - 4)}` : null,
    direction: index % 4 === 0 ? "both" : index % 4 === 1 ? "left" : index % 4 === 2 ? "right" : "front",
    level,
    difficulty,
    attributes: (index % 5 === 0 ? { plane: "floor" } : index % 5 === 1 ? { plane: "upright" } : {}) as Record<string, string>,
    videoUrl: null,
    notes: "",
    totalReps: 40 + ((index * 37) % 260),
    createdAt: new Date(now.getTime() - (200 - index * 4) * 86_400_000).toISOString(),
    updatedAt: at,
    lastTrainedAt: addDays(t, -ago),
    archived: false,
  }));

  const sessions: Book["sessions"] = [];
  const moveLogs: Book["moveLogs"] = [];
  const kinds: SessionKind[] = ["training", "training", "conditioning", "training", "battle", "rest"];
  for (let week = 0; week < 9; week += 1) {
    for (let day = 0; day < 6; day += 1) {
      const offset = week * 7 + day;
      const date = addDays(t, -offset);
      if (offset > 62) continue;
      const kind = kinds[(week + day) % kinds.length] ?? "training";
      const touched = moves.slice((week + day) % 6, ((week + day) % 6) + 3).map((move) => move.id);
      const isDrill = kind === "training" && day % 3 === 0;
      const reps = isDrill ? 12 + ((offset * 7) % 40) : 0;
      sessions.push({
        id: `demo-session-${week}-${day}`,
        kind,
        date,
        createdAt: `${date}T19:30:00.000Z`,
        durationMin: kind === "rest" ? 0 : kind === "battle" ? 150 : 55 + ((offset * 5) % 40),
        note:
          kind === "battle"
            ? "Random 2-on-2 at the jam. Answer round felt good."
            : isDrill
              ? "Six-step to CC, slow then at tempo."
              : "",
        detail: isDrill
          ? { type: "drill", moveId: touched[0] ?? "demo-move-4", reps, target: 40 }
          : kind === "conditioning"
            ? { type: "tabata", rounds: 8, workSeconds: 20, restSeconds: 10, bodyCheck: 6 }
            : kind === "battle"
              ? { type: "spar", mode: "duo", roundSeconds: 90, rounds: 3, partnerId: "demo-person-0" }
              : {
                felt: null,
                location: null,
                event: null,
                sessionName: null,
                restType: null,
                sleepHours: null,
                sleepQuality: null,
                sore: null,
                type: "plain",
              },
        moveIds: kind === "rest" ? [] : touched,
      });
      if (isDrill && touched[0]) {
        moveLogs.push({
          id: `demo-log-${week}-${day}`,
          moveId: touched[0],
          date,
          reps,
          note: "",
          createdAt: `${date}T19:45:00.000Z`,
        });
      }
    }
  }

  const rounds: BattlePlan["rounds"] = [
    {
      id: "demo-round-prelims",
      name: "Prelims",
      entries: [
        {
          id: "demo-entry-1",
          items: [
            { id: "demo-item-1", moveId: "demo-move-0", role: "flow" as RoundRole, note: "" },
            { id: "demo-item-2", moveId: "demo-move-4", role: "flow" as RoundRole, note: "" },
            { id: "demo-item-3", moveId: "demo-move-10", role: "hit" as RoundRole, note: "" },
          ],
        },
      ],
    },
    {
      id: "demo-round-top32",
      name: "Top 32",
      entries: [
        {
          id: "demo-entry-2",
          items: [
            { id: "demo-item-4", moveId: "demo-move-1", role: "flow" as RoundRole, note: "" },
            { id: "demo-item-5", moveId: "demo-move-5", role: "build" as RoundRole, note: "" },
            { id: "demo-item-6", moveId: "demo-move-15", role: "hit" as RoundRole, note: "" },
            { id: "demo-item-7", moveId: "demo-move-13", role: "peak" as RoundRole, note: "" },
          ],
        },
      ],
    },
    { id: "demo-round-top16", name: "Top 16", entries: [] },
  ];

  const person = (id: string, name: string, role: Book["people"][number]["role"], note: string) => ({
    id,
    name,
    role,
    note,
    signatureMoveIds: ["demo-move-10", "demo-move-15"],
    gamePlan: "Starts fast, fades in the third. Answer with foundation, close with freezes.",
    createdAt: at,
  });

  const stance = (offsetDays: number, scores: Record<StanceKey, number>) => ({
    id: `demo-stance-${offsetDays}`,
    createdAt: new Date(now.getTime() - offsetDays * 86_400_000).toISOString(),
    scores,
    note: "",
  });

  return {
    ...book,
    profile: {
      ...book.profile,
      displayName: "Thai-Rock",
      birthDate: "2003-04-12",
      startedAt: addDays(t, -240),
    },
    moves,
    sessions,
    moveLogs,
    journal: [
      {
        id: "demo-journal-1",
        moveId: "demo-move-4",
        body: "Hands too far forward. When the hips stay over the shoulders it finally travels.",
        createdAt: new Date(now.getTime() - 3 * 86_400_000).toISOString(),
      },
      {
        id: "demo-journal-2",
        moveId: "demo-move-10",
        body: "Stack the shoulder before the kick. Stalling at 630 instead of 720 still reads.",
        createdAt: new Date(now.getTime() - 9 * 86_400_000).toISOString(),
      },
    ],
    sets: [
      { id: "demo-set-1", name: "Warm-up footwork", moveIds: ["demo-move-4", "demo-move-5", "demo-move-6"], level: 81, createdAt: at },
      { id: "demo-set-2", name: "Power round", moveIds: ["demo-move-10", "demo-move-11", "demo-move-13"], level: 76, createdAt: at },
    ],
    plans: [
      { id: "demo-plan-1", name: "Jam — October", rounds, updatedAt: at },
    ],
    battles: [
      {
        id: "demo-battle-1",
        name: "Autumn Jam",
        date: addDays(t, 24),
        location: "Rotterdam",
        planId: "demo-plan-1",
        tasks: [
          { id: "demo-task-1", label: "Film the new opener", date: addDays(t, 4), done: false },
          { id: "demo-task-2", label: "Spar 3 rounds with a left-footer", date: addDays(t, 9), done: false },
          { id: "demo-task-3", label: "Run the plan end to end", date: addDays(t, 16), done: false },
        ],
      },
    ],
    people: [
      person("demo-person-0", "Mika", "rival", "Local killer. Left-footed, huge first round."),
      person("demo-person-1", "Sanne", "sparring", "Best footwork in the crew."),
      person("demo-person-2", "Jo", "crew", "Crew mate, power specialist."),
    ],
    habits: [
      { id: "demo-habit-1", name: "Mobility 10 min", perWeek: 5, checkins: [addDays(t, -1), addDays(t, -2)] },
      { id: "demo-habit-2", name: "Toprock on beat", perWeek: 4, checkins: [addDays(t, -1)] },
      { id: "demo-habit-3", name: "Film one set", perWeek: 2, checkins: [] },
    ],
    goals: [
      { id: "demo-goal-1", title: "Windmill 20 clean reps", target: 20, progress: 12, dueDate: addDays(t, 30) },
      { id: "demo-goal-2", title: "Own 5 freezes", target: 5, progress: 2, dueDate: addDays(t, 90) },
    ],
    notes: [
      { id: "demo-note-1", body: "Ask Jo about the shoulder stack on airchairs.", date: addDays(t, -1), createdAt: at, pinned: true },
      { id: "demo-note-2", body: "Jam on the 12th — bring two sets, not five.", date: addDays(t, -4), createdAt: at, pinned: false },
    ],
    injuries: [
      { id: "demo-injury-1", label: "Left wrist", startedAt: addDays(t, -6), archivedAt: null, note: "Taping for freezes. No airchairs this week." },
      { id: "demo-injury-2", label: "Right knee", startedAt: addDays(t, -80), archivedAt: addDays(t, -40), note: "" },
    ],
    stances: [
      stance(30, {
        foundation: 4,
        originality: 2,
        dynamics: 3,
        execution: 4,
        cypher: 3,
      }),
      stance(1, {
        foundation: 4,
        originality: 3,
        dynamics: 4,
        execution: 4,
        cypher: 3,
      }),
    ],
    updatedAt: at,
  };
}

export function createDemoMeta() {
  return { id: createId() };
}
