import { currentLiftModalStyles as modalStyles, currentLiftStyles as styles } from "@/assets";
import { BarbellDisplay, LastLiftContent, WeightPlate, WorkoutMenuModal, WorkoutSummaryData, WorkoutSummaryModal } from "@/components";
import { useActiveWorkout } from "@/context/ActiveWorkoutContext";
import { getExercisesWithLastWeightByWorkout } from "@/db/queries/exercises";
import { logWeight } from "@/db/queries/weights";
import { getWorkoutsByProgram } from "@/db/queries/workout";
import { BAR_WEIGHT, WEIGHT_LIST } from "@/utils";
import Entypo from "@expo/vector-icons/Entypo";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Modal,
  Pressable,
  Text,
  TouchableWithoutFeedback,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

interface CurrentLiftProps {
  liftName: string;
  desc: string;
  lastWeight?: number;
  totalSets: number;
  reps?: number;
}

type WorkoutOption = Awaited<ReturnType<typeof getWorkoutsByProgram>>[number];
type ExerciseType = Awaited<ReturnType<typeof getExercisesWithLastWeightByWorkout>>[number];

const SWIPE_DISTANCE = 60;
const SWIPE_VELOCITY = 500;
/** How much the content follows the finger: freely toward a lift, rubber-band at the ends. */
const SWIPE_FOLLOW = 0.6;
const SWIPE_RESIST = 0.15;
/** Visual offset at which the edge hint is fully shown (matches the commit distance). */
const HINT_FULL_AT = SWIPE_DISTANCE * SWIPE_FOLLOW;

type WeightsMap = Record<number, Record<number, number>>;

const onlyTouched = (weights: WeightsMap, touched: Set<number>): WeightsMap =>
  Object.fromEntries(
    Object.entries(weights).filter(([id]) => touched.has(Number(id))),
  );

const firstParam = (value: string | string[] | undefined) => {
  if (Array.isArray(value)) return value[0];
  return value;
};

export default function CurrentLift({
  liftName = "",
  desc = "",
  lastWeight = 0,
  totalSets = 3,
  reps = 5,
}: CurrentLiftProps) {
  const params = useLocalSearchParams<{
    start?: string | string[];
    programId?: string | string[];
    workoutId?: string | string[];
    workoutTitle?: string | string[];
    workoutSummary?: string | string[];
  }>();
  const startParam = firstParam(params.start);
  const programIdParam = firstParam(params.programId);
  const workoutTitleParam = firstParam(params.workoutTitle);
  const workoutSummaryParam = firstParam(params.workoutSummary);
  const workoutIdParam = firstParam(params.workoutId);

  const {
    programId: activeProgramId,
    workoutId: activeWorkoutId,
    workoutTitle: activeWorkoutTitle,
    exercises: activeExercises,
    exerciseWeights: activeExerciseWeights,
    setWorkoutData,
    touchedExerciseIds,
    updateWeights,
    markTouched,
    markSaved,
    clearWorkout,
  } = useActiveWorkout();

  const [totalWeight, setTotalWeight] = useState(lastWeight || 0);
  const [currentSet, setCurrentSet] = useState(1);
  const [workoutExercises, setWorkoutExercises] = useState<ExerciseType[]>([]);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [exerciseWeights, setExerciseWeights] = useState<Record<number, Record<number, number>>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [workoutSaved, setWorkoutSaved] = useState(false);
  const [isStartModalVisible, setIsStartModalVisible] = useState(
    Boolean(startParam) && !workoutIdParam && !activeWorkoutId,
  );
  const [workouts, setWorkouts] = useState<WorkoutOption[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(
    programIdParam ? Number(programIdParam) : (activeProgramId ?? null),
  );
  const [isLoadingStartData, setIsLoadingStartData] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [isMenuModalVisible, setIsMenuModalVisible] = useState(false);
  const [isSummaryModalVisible, setIsSummaryModalVisible] = useState(false);
  const [summaryData, setSummaryData] = useState<WorkoutSummaryData | null>(null);
  const workoutStartTimeRef = useRef<number>(0);
  useEffect(() => {
    workoutStartTimeRef.current = Date.now();
  }, []);

  const currentExercise: ExerciseType | null = workoutExercises[currentExerciseIndex] ?? null;
  const fallbackWorkoutTitle = workoutTitleParam ?? activeWorkoutTitle ?? liftName;

  const activeLiftName = currentExercise?.name ?? fallbackWorkoutTitle;
  const activeLiftDescription = currentExercise?.description ?? workoutSummaryParam ?? desc;
  const activeTotalSets = currentExercise?.sets ?? totalSets;
  const activeReps = currentExercise?.reps ?? reps;

  // Re-sync the start modal when the route params / active workout change (adjust state during render).
  const startSyncKey = [programIdParam, startParam, workoutIdParam, activeWorkoutId, activeProgramId].join("|");
  const [prevStartSyncKey, setPrevStartSyncKey] = useState(startSyncKey);
  if (prevStartSyncKey !== startSyncKey) {
    setPrevStartSyncKey(startSyncKey);
    setIsStartModalVisible(Boolean(startParam) && !workoutIdParam && !activeWorkoutId);
    setSelectedProgramId(programIdParam ? Number(programIdParam) : (activeProgramId ?? null));
  }

  useEffect(() => {
    if (!isStartModalVisible) return;

    let isActive = true;

    const loadStartData = async () => {
      setIsLoadingStartData(true);
      setStartError(null);

      try {
        if (!selectedProgramId) {
          setWorkouts([]);
          setStartError("Open a program to choose a workout.");
          return;
        }

        {
          const programWorkouts = await getWorkoutsByProgram(selectedProgramId);
          if (!isActive) return;
          setWorkouts(programWorkouts);
        }
      } catch (error) {
        if (!isActive) return;
        setStartError("Unable to load workouts.");
        console.error("Error loading start modal data:", error);
      } finally {
        if (isActive) setIsLoadingStartData(false);
      }
    };

    loadStartData();

    return () => {
      isActive = false;
    };
  }, [isStartModalVisible, selectedProgramId]);

  useEffect(() => {
    if (!workoutIdParam) {
      if (activeWorkoutId && activeExercises.length > 0) {
        // Syncing from ActiveWorkoutContext; this effect also owns the async DB load below.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setWorkoutExercises(activeExercises);
        setExerciseWeights((prev) =>
          Object.keys(prev).length > 0 ? prev : activeExerciseWeights,
        );
        return;
      }
      setWorkoutExercises([]);
      setCurrentExerciseIndex(0);
      setCurrentSet(1);
      return;
    }

    let isActive = true;

    const loadExercises = async () => {
      const wId = Number(workoutIdParam);
      if (activeWorkoutId === wId && activeExercises.length > 0) {
        setWorkoutExercises(activeExercises);
        setExerciseWeights((prev) =>
          Object.keys(prev).length > 0 ? prev : activeExerciseWeights,
        );
        return;
      }

      try {
        const exercisesData = await getExercisesWithLastWeightByWorkout(wId);
        if (!isActive) return;
        setWorkoutExercises(exercisesData);
        setCurrentExerciseIndex(0);
        setCurrentSet(1);
        setWorkoutSaved(false);
        workoutStartTimeRef.current = Date.now();

        const weightMap: Record<number, Record<number, number>> = {};
        exercisesData.forEach((ex: any) => {
          const lastWt = ex.lastWeight ?? 0;
          const numSets = ex.sets ?? totalSets;
          weightMap[ex.id] = {};
          for (let s = 1; s <= numSets; s++) {
            weightMap[ex.id][s] = lastWt;
          }
        });
        setExerciseWeights(weightMap);

        if (exercisesData.length > 0) {
          setTotalWeight(weightMap[exercisesData[0].id]?.[1] ?? 0);
        }

        setWorkoutData({
          programId: programIdParam ? Number(programIdParam) : null,
          workoutId: wId,
          workoutTitle: workoutTitleParam ?? null,
          workoutWeek: null,
          exercises: exercisesData,
          exerciseWeights: weightMap,
        });
      } catch (error) {
        console.error("Error loading exercises:", error);
      } finally {
        // exercises loaded
      }
    };

    loadExercises();

    return () => {
      isActive = false;
    };
  }, [
    workoutIdParam,
    totalSets,
    setWorkoutData,
    workoutTitleParam,
    programIdParam,
    activeWorkoutId,
    activeExercises,
    activeExerciseWeights,
  ]);

  const prevExerciseWeightsRef = useRef(exerciseWeights);
  useEffect(() => {
    if (prevExerciseWeightsRef.current === exerciseWeights) return;
    prevExerciseWeightsRef.current = exerciseWeights;
    if ((workoutIdParam || activeWorkoutId) && workoutExercises.length > 0) {
      updateWeights(exerciseWeights);
    }
  }, [exerciseWeights, workoutIdParam, activeWorkoutId, workoutExercises.length, updateWeights]);

  const calculatePlates = (weight: number): number[] => {
    const weightsPerSide = (weight - BAR_WEIGHT) / 2;
    const plates: number[] = [];
    let remaining = weightsPerSide;

    for (const plate of WEIGHT_LIST.toReversed()) {
      while (remaining >= plate) {
        plates.push(plate);
        remaining -= plate;
      }
    }

    return plates;
  };

  const plates = calculatePlates(totalWeight);
  const topRowWeights = WEIGHT_LIST.toReversed().slice(0, 3);
  const bottomRowWeights = WEIGHT_LIST.toReversed().slice(3);

  // Jump to another lift without touching any logged weights. Forward lands on
  // set 1, back lands on the last set (same as the arrows).
  const goToExercise = (index: number, set: "first" | "last"): boolean => {
    if (workoutSaved || isStartModalVisible) return false;
    const exercise = workoutExercises[index];
    if (!exercise || index === currentExerciseIndex) return false;
    const targetSet = set === "last" ? (exercise.sets ?? totalSets) : 1;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCurrentExerciseIndex(index);
    setCurrentSet(targetSet);
    setTotalWeight(exerciseWeights[exercise.id]?.[targetSet] ?? 0);
    return true;
  };

  const { width: screenWidth } = useWindowDimensions();
  /** Horizontal offset of the lift content while swiping. */
  const swipeX = useSharedValue(0);
  /** 1 while the finger is down, fades to 0 on release; gates the edge hints. */
  const hintVisible = useSharedValue(0);
  /** Direction of a swipe that just changed lift (1 = next, -1 = prev, 0 = none). */
  const pendingSwipe = useSharedValue(0);

  const canGoNext = !workoutSaved && currentExerciseIndex < workoutExercises.length - 1;
  const canGoPrev = !workoutSaved && currentExerciseIndex > 0;
  const nextLiftName = canGoNext ? workoutExercises[currentExerciseIndex + 1]?.name : undefined;
  const prevLiftName = canGoPrev ? workoutExercises[currentExerciseIndex - 1]?.name : undefined;

  const handleLiftSwipe = (direction: "next" | "prev") => {
    const moved =
      direction === "next"
        ? goToExercise(currentExerciseIndex + 1, "first")
        : goToExercise(currentExerciseIndex - 1, "last");
    if (moved) {
      pendingSwipe.set(direction === "next" ? 1 : -1);
    } else {
      swipeX.set(withSpring(0, { damping: 20, stiffness: 300, overshootClamping: true }));
    }
  };

  // Once the new lift has rendered off-screen, slide it in from the opposite side.
  useEffect(() => {
    const direction = pendingSwipe.get();
    if (!direction) return;
    pendingSwipe.set(0);
    swipeX.set(direction * screenWidth * 0.35);
    swipeX.set(withTiming(0, { duration: 220, easing: Easing.out(Easing.cubic) }));
  }, [currentExerciseIndex, screenWidth, swipeX, pendingSwipe]);

  const liftContentAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: swipeX.value }],
    opacity: interpolate(Math.abs(swipeX.value), [0, 120], [1, 0.35], Extrapolation.CLAMP),
  }));

  const nextHintAnimatedStyle = useAnimatedStyle(() => {
    const progress = interpolate(-swipeX.value, [0, HINT_FULL_AT], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: progress * hintVisible.value,
      transform: [{ translateX: (1 - progress) * 24 }, { scale: 0.85 + progress * 0.15 }],
    };
  });

  const prevHintAnimatedStyle = useAnimatedStyle(() => {
    const progress = interpolate(swipeX.value, [0, HINT_FULL_AT], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: progress * hintVisible.value,
      transform: [{ translateX: (progress - 1) * 24 }, { scale: 0.85 + progress * 0.15 }],
    };
  });

  // Horizontal swipe on empty screen area changes lift. Weight plates have their
  // own pan gesture that activates first, so swipes on them still change weight.
  const liftSwipeGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-30, 30])
        .failOffsetY([-20, 20])
        .onStart(() => {
          hintVisible.set(1);
        })
        .onUpdate((e) => {
          const allowed = e.translationX < 0 ? canGoNext : canGoPrev;
          swipeX.set(e.translationX * (allowed ? SWIPE_FOLLOW : SWIPE_RESIST));
        })
        .onEnd((e) => {
          hintVisible.set(withTiming(0, { duration: 150 }));
          let direction: "next" | "prev" | null = null;
          if (e.translationX < -SWIPE_DISTANCE || e.velocityX < -SWIPE_VELOCITY) {
            direction = "next";
          } else if (e.translationX > SWIPE_DISTANCE || e.velocityX > SWIPE_VELOCITY) {
            direction = "prev";
          }
          const allowed = direction === "next" ? canGoNext : direction === "prev" ? canGoPrev : false;
          if (direction && allowed) {
            // Slide the current lift off-screen, then swap; the effect above slides the new one in.
            const exitX = (direction === "next" ? -1 : 1) * screenWidth;
            const dir = direction;
            swipeX.set(
              withTiming(exitX, { duration: 160, easing: Easing.in(Easing.quad) }, (finished) => {
                if (finished) scheduleOnRN(handleLiftSwipe, dir);
              }),
            );
          } else {
            swipeX.set(withSpring(0, { damping: 20, stiffness: 300, overshootClamping: true }));
          }
        })
        .withTestId("lift-swipe"),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentExerciseIndex, workoutExercises, exerciseWeights, workoutSaved, isStartModalVisible, totalSets, canGoNext, canGoPrev, screenWidth],
  );

  const getRightNavContent = () => {
    if (currentSet < activeTotalSets) {
      return <Entypo name="arrow-bold-right" size={42} color="white" />;
    }
    if (workoutExercises.length === 0) {
      return <Text style={styles.nextLiftText}>Next Lift</Text>;
    }
    if (currentExerciseIndex < workoutExercises.length - 1) {
      return <Text style={styles.nextLiftText}>Next Lift</Text>;
    }
    if (workoutSaved) {
      return <Text style={styles.nextLiftText}>Workout Done</Text>;
    }
    if (isSaving) {
      return <ActivityIndicator color="white" size="small" />;
    }
    return <Text style={styles.nextLiftText}>Finish</Text>;
  };

  const weightChangeTextHandler = (text: string) => {
    const numericValue = parseFloat(text);

    if (numericValue >= 1999) return;

    const newWeight = isNaN(numericValue) || numericValue < 0 ? 0 : numericValue;
    setTotalWeight(newWeight);
    if (currentExercise) {
      if (newWeight !== totalWeight) markTouched(currentExercise.id);
      setExerciseWeights(prev => ({
        ...prev,
        [currentExercise.id]: { ...prev[currentExercise.id], [currentSet]: newWeight },
      }));
    }
  };

  const weightChangeHandler = (
    weightToAdd: number,
    direction: "up" | "down",
  ) => {
    const change = direction === "up" ? weightToAdd : -weightToAdd;
    const newWeight = totalWeight + change;
    if (newWeight >= 0 && newWeight <= 1000) {
      setTotalWeight(newWeight);
      if (currentExercise) {
        markTouched(currentExercise.id);
        setExerciseWeights(prev => ({
          ...prev,
          [currentExercise.id]: { ...prev[currentExercise.id], [currentSet]: newWeight },
        }));
      }
    }
  };

  const closeStartModal = () => {
    setIsStartModalVisible(false);
    if (workouts.length > 0) {
      router.replace("/currentlift" as any);
    } else {
      router.replace("/");
    }
  };

  const selectWorkout = async (workout: WorkoutOption) => {
    setIsStartModalVisible(false);
    router.replace({
      pathname: "/currentlift" as any,
      params: {
        programId: String(selectedProgramId ?? ""),
        workoutId: String(workout.id),
        workoutTitle: workout.title,
        workoutSummary: workout.exercises?.length
          ? workout.exercises.join(" • ")
          : workout.title,
      },
    });
  };

  const calculateAndShowSummary = (weightsMap: Record<number, Record<number, number>>) => {
    const durationSeconds = Math.max(1, Math.round((Date.now() - workoutStartTimeRef.current) / 1000));
    let exercisesWithWeightCount = 0;
    let totalVolume = 0;
    let maxWeight = 0;
    let maxWeightExerciseName = "";

    const exerciseList = workoutExercises.length > 0 ? workoutExercises : (currentExercise ? [currentExercise] : []);

    exerciseList.forEach(ex => {
      const numSets = ex.sets ?? totalSets;
      const repsCount = ex.reps ?? reps;
      let hasWeightAboveZero = false;

      for (let s = 1; s <= numSets; s++) {
        const w = weightsMap[ex.id]?.[s] ?? 0;
        if (w > 0) {
          hasWeightAboveZero = true;
          totalVolume += w * repsCount;
          if (w > maxWeight) {
            maxWeight = w;
            maxWeightExerciseName = ex.name;
          }
        }
      }

      if (hasWeightAboveZero) {
        exercisesWithWeightCount++;
      }
    });

    const summary: WorkoutSummaryData = {
      durationSeconds,
      exercisesWithWeightCount,
      totalExercisesCount: exerciseList.length,
      totalVolume,
      maxWeight,
      maxWeightExerciseName,
    };

    setSummaryData(summary);
    setIsSummaryModalVisible(true);
  };

  const handleSaveWorkout = async () => {
    if (isSaving || workoutSaved) return;
    setIsSaving(true);
    try {
      const touched = new Set(touchedExerciseIds);
      if (currentExercise) touched.add(currentExercise.id);
      const touchedWeights = onlyTouched(exerciseWeights, touched);

      const savePromises: Promise<unknown>[] = [];
      workoutExercises.forEach(ex => {
        if (!touched.has(ex.id)) return;
        const numSets = ex.sets ?? totalSets;
        for (let s = 1; s <= numSets; s++) {
          const weight = exerciseWeights[ex.id]?.[s];
          if (weight != null) savePromises.push(logWeight(ex.id, weight));
        }
      });
      await Promise.all(savePromises);
      setWorkoutSaved(true);
      markSaved();
      calculateAndShowSummary(touchedWeights);
    } catch (error) {
      console.error("Error saving workout:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleFinishWorkoutEarly = async () => {
    if (isSaving || workoutSaved) return;
    setIsSaving(true);
    try {
      const updatedWeights: Record<number, Record<number, number>> = { ...exerciseWeights };
      const savePromises: Promise<unknown>[] = [];
      const touched = new Set(touchedExerciseIds);

      if (workoutExercises.length > 0) {
        workoutExercises.forEach((ex, exIndex) => {
          if (!touched.has(ex.id)) return;
          const numSets = ex.sets ?? totalSets;
          if (!updatedWeights[ex.id]) {
            updatedWeights[ex.id] = {};
          }
          for (let s = 1; s <= numSets; s++) {
            let weight = updatedWeights[ex.id]?.[s] ?? 0;
            if (exIndex > currentExerciseIndex || (exIndex === currentExerciseIndex && s > currentSet)) {
              weight = 0;
            }
            updatedWeights[ex.id][s] = weight;
            savePromises.push(logWeight(ex.id, weight));
          }
        });
      } else if (currentExercise) {
        const numSets = currentExercise.sets ?? totalSets;
        if (!updatedWeights[currentExercise.id]) {
          updatedWeights[currentExercise.id] = {};
        }
        for (let s = 1; s <= numSets; s++) {
          let weight = updatedWeights[currentExercise.id]?.[s] ?? 0;
          if (s > currentSet) {
            weight = 0;
          }
          updatedWeights[currentExercise.id][s] = weight;
          savePromises.push(logWeight(currentExercise.id, weight));
        }
      }

      setExerciseWeights(updatedWeights);
      await Promise.all(savePromises);
      setWorkoutSaved(true);
      markSaved();
      setIsMenuModalVisible(false);
      calculateAndShowSummary(
        workoutExercises.length > 0 ? onlyTouched(updatedWeights, touched) : updatedWeights,
      );
    } catch (error) {
      console.error("Error finishing workout early:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReturnHome = () => {
    setIsSummaryModalVisible(false);
    clearWorkout();
    router.replace("/" as any);
  };

  const handleSelectDescription = () => {
    setIsMenuModalVisible(false);
    router.push({
      pathname: "/descriptionModal" as any,
      params: {
        title: activeLiftName,
        description: activeLiftDescription,
      },
    });
  };

  const modalBody = (
    <FlatList
      data={workouts}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => (
        <Pressable
          style={modalStyles.itemButton}
          onPress={() => selectWorkout(item)}
        >
          <Text style={modalStyles.itemTitle}>{item.title}</Text>
        </Pressable>
      )}
      ListEmptyComponent={
        <Text style={modalStyles.emptyText}>
          No workouts found for this program.
        </Text>
      }
    />
  );

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={styles.screen}>
      <GestureDetector gesture={liftSwipeGesture}>
      <SafeAreaView style={styles.container}>
        <Modal
          visible={isStartModalVisible}
          animationType="fade"
          transparent
          onRequestClose={closeStartModal}
        >
          <View style={modalStyles.backdrop}>
            <Pressable
              style={modalStyles.backdropPressable}
              onPress={closeStartModal}
            />
            <View style={modalStyles.sheet}>
              <View style={modalStyles.sheetHeader}>
                <Text style={modalStyles.sheetTitle}>Choose Workout</Text>
                <Pressable onPress={closeStartModal} hitSlop={20}>
                  <Text style={modalStyles.closeText}>X</Text>
                </Pressable>
              </View>

              {startError ? <Text style={modalStyles.errorText}>{startError}</Text> : null}

              {isLoadingStartData ? (
                <ActivityIndicator color="#f5f5f5" size="large" />
              ) : (
                modalBody
              )}
            </View>
          </View>
        </Modal>
        <WorkoutMenuModal
          visible={isMenuModalVisible}
          onClose={() => setIsMenuModalVisible(false)}
          onSelectDescription={handleSelectDescription}
          onFinishWorkoutEarly={handleFinishWorkoutEarly}
          isSaving={isSaving}
          workoutSaved={workoutSaved}
        />
        <WorkoutSummaryModal
          visible={isSummaryModalVisible}
          summaryData={summaryData}
          onReturnHome={handleReturnHome}
        />
        {prevLiftName ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.liftHint, styles.liftHintLeft, prevHintAnimatedStyle]}
          >
            <Entypo name="chevron-left" size={32} color="#f6a800" />
            <Text style={styles.liftHintLabel}>Prev</Text>
            <Text style={styles.liftHintName} numberOfLines={2}>{prevLiftName}</Text>
          </Animated.View>
        ) : null}
        {nextLiftName ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.liftHint, styles.liftHintRight, nextHintAnimatedStyle]}
          >
            <Entypo name="chevron-right" size={32} color="#f6a800" />
            <Text style={styles.liftHintLabel}>Next</Text>
            <Text style={styles.liftHintName} numberOfLines={2}>{nextLiftName}</Text>
          </Animated.View>
        ) : null}
        <Animated.View style={liftContentAnimatedStyle}>
          <View>
            <View style={styles.header}>
              {/* <View style={styles.headerSpacer} /> */}
              <View style={styles.headerContent}>
                <Text
                  style={styles.exerciseName}
                  numberOfLines={2}
                  ellipsizeMode="tail"
                >
                  {activeLiftName}
                </Text>
              </View>
              <Pressable
                style={styles.menuButton}
                hitSlop={24}
                onPress={() => setIsMenuModalVisible(true)}
              >
                <Entypo name="dots-three-vertical" size={20} color="#929292" />
              </Pressable>
            </View>
            <View style={styles.weightSection}>
              <BarbellDisplay
                plates={plates}
                totalWeight={totalWeight}
                weightChangeHandler={weightChangeTextHandler}
              />
              <LastLiftContent
                lastWeight={currentExercise?.lastWeight}
              />
            </View>
          </View>
          <View>
            <View style={styles.weightsStack}>
              <View style={styles.weightsRow}>
                {topRowWeights.map((weight) => (
                  <WeightPlate
                    key={`w_${weight}`}
                    weight={weight}
                    onSwipeDown={() => weightChangeHandler(weight, "down")}
                    onSwipeUp={() => weightChangeHandler(weight, "up")}
                  />
                ))}
              </View>
              <View style={styles.weightsRow}>
                {bottomRowWeights.map((weight) => (
                  <WeightPlate
                    key={`w_${weight}`}
                    weight={weight}
                    onSwipeDown={() => weightChangeHandler(weight, "down")}
                    onSwipeUp={() => weightChangeHandler(weight, "up")}
                  />
                ))}
              </View>
            </View>
            <Text style={styles.swipeHint}>Swipe up or down to change weight</Text>
          </View>
          <View style={styles.setsRepsSection}>
            <View style={styles.repsContainer}>
              <Text style={styles.sectionLabel}>Reps</Text>
              <View style={[styles.numberBox, styles.numberBoxCentered]}>
                <Text style={styles.numberText}>{activeReps}</Text>
              </View>
            </View>
            <View style={styles.setsContainer}>
              <Text style={styles.sectionLabel}>Sets</Text>
              <View style={styles.setsRow}>
                <View style={styles.numberBox}>
                  <Text style={styles.numberText}>{currentSet}</Text>
                </View>
                <Text style={styles.ofText}>of</Text>
                <View style={styles.numberBox}>
                  <Text style={styles.numberText}>{activeTotalSets}</Text>
                </View>
              </View>
            </View>
          </View>
        </Animated.View>
        <View style={styles.navContainer}>
          <Pressable
            hitSlop={24}
            style={styles.navButton}
            onPress={() => {
              if (currentSet > 1) {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                const prevSet = currentSet - 1;
                setCurrentSet(prevSet);
                setTotalWeight(exerciseWeights[currentExercise?.id ?? -1]?.[prevSet] ?? 0);
              } else if (currentExerciseIndex > 0) {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                const prevIndex = currentExerciseIndex - 1;
                const prevExercise = workoutExercises[prevIndex];
                const prevSets = prevExercise?.sets ?? totalSets;
                setCurrentExerciseIndex(prevIndex);
                setCurrentSet(prevSets);
                setTotalWeight(exerciseWeights[prevExercise?.id ?? -1]?.[prevSets] ?? 0);
              }
            }}
          >
            {currentSet === 1 && currentExerciseIndex === 0 ? (
              <Text style={styles.nextLiftText}>Prev Lift</Text>
            ) : (
              <Entypo name="arrow-bold-left" size={42} color="white" />
            )}
          </Pressable>
          <Pressable
            hitSlop={24}
            style={styles.navButton}
            onPress={() => {
              if (workoutSaved) return;
              if (currentExercise) markTouched(currentExercise.id);
              if (currentSet < activeTotalSets) {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                const nextSet = currentSet + 1;
                setCurrentSet(nextSet);
                if (currentExercise) {
                  setExerciseWeights(prev => ({
                    ...prev,
                    [currentExercise.id]: { ...prev[currentExercise.id], [nextSet]: totalWeight },
                  }));
                }
              } else if (workoutExercises.length > 0 && currentExerciseIndex < workoutExercises.length - 1) {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                const nextIndex = currentExerciseIndex + 1;
                const nextExercise = workoutExercises[nextIndex];
                setCurrentExerciseIndex(nextIndex);
                setCurrentSet(1);
                setTotalWeight(exerciseWeights[nextExercise?.id ?? -1]?.[1] ?? 0);
              } else if (workoutExercises.length > 0) {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                handleSaveWorkout();
              }
            }}
          >
            {getRightNavContent()}
          </Pressable>
        </View>
      </SafeAreaView>
      </GestureDetector>
      </View>
    </TouchableWithoutFeedback>
  );
}


