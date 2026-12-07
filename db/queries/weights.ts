import { and, desc, eq, gt, inArray } from "drizzle-orm";
import { db } from "../index";
import { weightEntries } from "../schema";

export const getWeightsByExercise = async (exerciseId: number) => {
    return await db
        .select()
        .from(weightEntries)
        .where(eq(weightEntries.exerciseId, exerciseId))
        .orderBy((weightEntries.loggedAt));
}

/** Most recent non-zero weight (untouched / skipped sets are logged as 0); falls back to the latest entry. */
export const getLastWeight = async (exerciseId: number) => {
    const [lastLifted] = await db
        .select()
        .from(weightEntries)
        .where(and(eq(weightEntries.exerciseId, exerciseId), gt(weightEntries.weight, 0)))
        .orderBy(desc(weightEntries.loggedAt), desc(weightEntries.id))
        .limit(1);
    if (lastLifted) return lastLifted;

    const [latest] = await db
        .select()
        .from(weightEntries)
        .where(eq(weightEntries.exerciseId, exerciseId))
        .orderBy(desc(weightEntries.loggedAt), desc(weightEntries.id))
        .limit(1);
    return latest ?? null;
}

export const logWeight = async (exerciseId: number, weight: number) => {
    const createDate = new Date().toISOString();

    return await db.insert(weightEntries)
        .values({
            exerciseId,
            weight,
            loggedAt: createDate,
            modifiedAt: createDate,
        })
        .returning({ id: weightEntries.id });
}

export const updateWeightEntry = (id: number, weight: number) => {
    return db.update(weightEntries)
        .set({
            weight,
            modifiedAt: new Date().toISOString()
        })
        .where(eq(weightEntries.id, id));
}

export const deleteWeightEntry = (id: number) => {
    return db.delete(weightEntries).where(eq(weightEntries.id, id));
}

export const getWeightEntriesByExercises = async (exerciseIds: number[]) => {
    if (exerciseIds.length === 0) return [];
    return await db
        .select()
        .from(weightEntries)
        .where(inArray(weightEntries.exerciseId, exerciseIds))
        .orderBy(desc(weightEntries.loggedAt));
}

export interface LastWeightInfo {
    weight: number | null;
    loggedAt: string;
}

export const getLastWeightsForExercises = async (
    exerciseIds: number[]
): Promise<Record<number, LastWeightInfo>> => {
    if (exerciseIds.length === 0) return {};
    const results = await db
        .select()
        .from(weightEntries)
        .where(inArray(weightEntries.exerciseId, exerciseIds))
        .orderBy(desc(weightEntries.loggedAt), desc(weightEntries.id));

    // Per exercise: the most recent non-zero weight (untouched / skipped sets are logged as 0),
    // falling back to the latest entry when every entry is 0.
    const latestByExercise: Record<number, (typeof results)[number]> = {};
    const lastLiftedByExercise: Record<number, (typeof results)[number]> = {};
    for (const entry of results) {
        latestByExercise[entry.exerciseId] ??= entry;
        if ((entry.weight ?? 0) > 0) lastLiftedByExercise[entry.exerciseId] ??= entry;
    }

    const map: Record<number, LastWeightInfo> = {};
    for (const [exIdStr, latest] of Object.entries(latestByExercise)) {
        const exerciseId = Number(exIdStr);
        const chosen = lastLiftedByExercise[exerciseId] ?? latest;

        map[exerciseId] = {
            weight: chosen.weight,
            loggedAt: chosen.loggedAt,
        };
    }
    return map;
};


