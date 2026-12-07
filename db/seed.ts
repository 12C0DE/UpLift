import { db } from "./index";
import { exercises, programs, weightEntries, workouts } from "./schema";

// Dev-only mock data. Runs once on an empty database (fresh install / wiped
// simulator) and never touches a database that already has programs in it.

type SeedExercise = { name: string; sets: number; reps: number; description: string; start: number; step: number };
type SeedWorkout = { title: string; week?: number; exercises: SeedExercise[] };
type SeedProgram = {
  name: string;
  workouts: SeedWorkout[];
  // Days ago each logged session happened, oldest first. Sessions cycle through the workouts in order.
  sessionDaysAgo: number[];
  modifiedDaysAgo: number;
};

const ex = (name: string, sets: number, reps: number, start: number, step: number, description: string): SeedExercise => ({
  name, sets, reps, start, step, description,
});

const PROGRAMS: SeedProgram[] = [
  {
    name: "Push Pull Legs",
    modifiedDaysAgo: 0,
    sessionDaysAgo: [20, 18, 16, 13, 11, 9, 6, 4, 1],
    workouts: [
      {
        title: "Push",
        week: 1,
        exercises: [
          ex("Bench Press", 4, 6, 185, 5, "Retract shoulder blades, bar to lower chest."),
          ex("Overhead Press", 3, 8, 95, 2.5, "Brace hard, squeeze glutes, press straight up."),
          ex("Incline Dumbbell Press", 3, 10, 55, 2.5, "30° bench, control the eccentric."),
          ex("Tricep Pushdown", 3, 12, 50, 2.5, "Elbows pinned to sides."),
        ],
      },
      {
        title: "Pull",
        week: 1,
        exercises: [
          ex("Deadlift", 3, 5, 275, 10, "Hinge, keep bar close, lock out with glutes."),
          ex("Barbell Row", 4, 8, 145, 5, "Torso ~45°, pull to belly button."),
          ex("Lat Pulldown", 3, 10, 120, 5, "Drive elbows down, chest up."),
          ex("Barbell Curl", 3, 12, 65, 2.5, "No swinging."),
        ],
      },
      {
        title: "Legs",
        week: 1,
        exercises: [
          ex("Back Squat", 4, 6, 225, 5, "Break at hips and knees together, hit depth."),
          ex("Romanian Deadlift", 3, 8, 185, 5, "Soft knees, stretch the hamstrings."),
          ex("Leg Press", 3, 10, 360, 10, "Full range, don't lock knees."),
          ex("Standing Calf Raise", 4, 15, 135, 5, "Pause at the bottom."),
        ],
      },
    ],
  },
  {
    name: "Upper / Lower",
    modifiedDaysAgo: 3,
    sessionDaysAgo: [35, 33, 30, 28, 26, 24],
    workouts: [
      {
        title: "Upper",
        week: 1,
        exercises: [
          ex("Bench Press", 3, 8, 175, 5, "Moderate grip, touch and go."),
          ex("Pull-Up", 3, 8, 0, 0, "Bodyweight. Full hang at the bottom."),
          ex("Seated Dumbbell Press", 3, 10, 50, 2.5, "Don't flare elbows."),
          ex("Cable Row", 3, 12, 130, 5, "Squeeze shoulder blades."),
        ],
      },
      {
        title: "Lower",
        week: 1,
        exercises: [
          ex("Front Squat", 3, 6, 165, 5, "Elbows high, upright torso."),
          ex("Hip Thrust", 3, 10, 205, 10, "Chin tucked, full lockout."),
          ex("Walking Lunge", 3, 12, 40, 5, "Dumbbells, 12 steps per leg."),
        ],
      },
    ],
  },
  {
    name: "5x5 Strength",
    modifiedDaysAgo: 7,
    sessionDaysAgo: [],
    workouts: [
      {
        title: "Workout A",
        exercises: [
          ex("Back Squat", 5, 5, 0, 0, "Add 5 lb each session."),
          ex("Bench Press", 5, 5, 0, 0, "Add 5 lb each session."),
          ex("Barbell Row", 5, 5, 0, 0, "Add 5 lb each session."),
        ],
      },
      {
        title: "Workout B",
        exercises: [
          ex("Back Squat", 5, 5, 0, 0, "Add 5 lb each session."),
          ex("Overhead Press", 5, 5, 0, 0, "Add 5 lb each session."),
          ex("Deadlift", 1, 5, 0, 0, "One heavy set of 5."),
        ],
      },
    ],
  },
];

const daysAgo = (days: number, hour = 18, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d;
};

// SQLite caps bound parameters per statement; keep inserts well under it.
const CHUNK = 150;

export async function seedDevData() {
  const existing = await db.select({ id: programs.id }).from(programs).limit(1);
  if (existing.length > 0) return;

  for (const p of PROGRAMS) {
    const stamp = daysAgo(p.modifiedDaysAgo, 9).toISOString();
    const [{ id: programId }] = await db
      .insert(programs)
      .values({ name: p.name, createdAt: daysAgo(40, 9).toISOString(), modifiedAt: stamp })
      .returning({ id: programs.id });

    const exerciseIdsByWorkout: { exerciseIds: number[]; spec: SeedExercise[] }[] = [];

    for (let wIdx = 0; wIdx < p.workouts.length; wIdx++) {
      const w = p.workouts[wIdx];
      const [{ id: workoutId }] = await db
        .insert(workouts)
        .values({ programId, title: w.title, week: w.week, orderIndex: wIdx, createdAt: stamp, modifiedAt: stamp })
        .returning({ id: workouts.id });

      const ids: number[] = [];
      for (let eIdx = 0; eIdx < w.exercises.length; eIdx++) {
        const e = w.exercises[eIdx];
        const [{ id }] = await db
          .insert(exercises)
          .values({
            workoutId,
            name: e.name,
            sets: e.sets,
            reps: e.reps,
            description: e.description,
            orderIndex: eIdx,
            createdAt: stamp,
            modifiedAt: stamp,
          })
          .returning({ id: exercises.id });
        ids.push(id);
      }
      exerciseIdsByWorkout.push({ exerciseIds: ids, spec: w.exercises });
    }

    // One weight entry per set, a few minutes apart, so the Logs screen groups them into sessions.
    const rows: (typeof weightEntries.$inferInsert)[] = [];
    p.sessionDaysAgo.forEach((dAgo, sessionIdx) => {
      const wIdx = sessionIdx % p.workouts.length;
      const cycle = Math.floor(sessionIdx / p.workouts.length);
      const { exerciseIds, spec } = exerciseIdsByWorkout[wIdx];
      let minute = 0;
      spec.forEach((e, eIdx) => {
        const top = e.start + e.step * cycle;
        for (let s = 0; s < e.sets; s++) {
          // Last set drops a little to look like real fatigue.
          const weight = s === e.sets - 1 && e.step > 0 ? top - e.step : top;
          const t = daysAgo(dAgo, 18, 0);
          t.setMinutes(minute);
          minute += 3;
          const iso = t.toISOString();
          rows.push({ exerciseId: exerciseIds[eIdx], weight, loggedAt: iso, modifiedAt: iso });
        }
      });
    });

    for (let i = 0; i < rows.length; i += CHUNK) {
      await db.insert(weightEntries).values(rows.slice(i, i + CHUNK));
    }
  }
}
