import { ActiveWorkoutProvider } from "@/context/ActiveWorkoutContext";
import React from "react";
import { Text, TextInput } from "react-native";
import { GestureHandlerRootView, State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import renderer, { act } from "react-test-renderer";
import CurrentLift from "../currentlift";

let mockSearchParams: Record<string, string> = {};

jest.mock("expo-router", () => ({
  useLocalSearchParams: () => mockSearchParams,
  router: {
    replace: jest.fn(),
    push: jest.fn(),
  },
}));

jest.mock("@/db/queries/exercises", () => ({
  getExercisesWithLastWeightByWorkout: jest.fn().mockImplementation(async (workoutId: number) => {
    if (workoutId === 1) {
      return [
        {
          id: 101,
          workoutId: 1,
          name: "Bench Press",
          sets: 2,
          reps: 5,
          description: "Chest compound press",
          lastWeight: 135,
        },
        {
          id: 102,
          workoutId: 1,
          name: "Incline Dumbbell Press",
          sets: 2,
          reps: 8,
          description: "Upper chest press",
          lastWeight: 50,
        },
      ];
    }
    return [];
  }),
}));

jest.mock("@/db/queries/workout", () => ({
  getWorkoutsByProgram: jest.fn().mockImplementation(async (programId: number) => [
    { id: 1, programId, title: "Chest Day", week: 1, exercises: ["Bench Press", "Incline DB"] },
  ]),
}));

jest.mock("@/db/queries/weights", () => ({
  logWeight: jest.fn().mockResolvedValue({ id: 1 }),
}));

// The lift changes once the slide-out animation finishes.
const waitForSwipeAnimation = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 400));
  });

describe("CurrentLift Screen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSearchParams = {};
  });

  it("shows startup modal when start param is provided without workoutId", async () => {
    mockSearchParams = { start: "true", programId: "1" };

    let component: any;
    await act(async () => {
      component = renderer.create(
        <GestureHandlerRootView>
          <ActiveWorkoutProvider>
            <CurrentLift totalSets={3} liftName="Default" desc="" />
          </ActiveWorkoutProvider>
        </GestureHandlerRootView>
      );
    });

    const instance = component.root;
    const textElements = instance.findAllByType(Text);
    const textValues = textElements.map((t: any) =>
      Array.isArray(t.props.children)
        ? t.props.children.join("")
        : String(t.props.children ?? "")
    );

    expect(textValues).toContain("Choose Workout");
  });

  it("loads exercise data and displays active lift name when workoutId is provided", async () => {
    mockSearchParams = {
      programId: "1",
      workoutId: "1",
      workoutTitle: "Chest Day",
    };

    let component: any;
    await act(async () => {
      component = renderer.create(
        <GestureHandlerRootView>
          <ActiveWorkoutProvider>
            <CurrentLift totalSets={3} liftName="" desc="" />
          </ActiveWorkoutProvider>
        </GestureHandlerRootView>
      );
    });

    const instance = component.root;
    const textElements = instance.findAllByType(Text);
    const textValues = textElements.map((t: any) =>
      Array.isArray(t.props.children)
        ? t.props.children.join("")
        : String(t.props.children ?? "")
    );

    expect(textValues).toContain("Bench Press");
    expect(textValues).toContain("Last lift:");
    expect(textValues).toContain("135");
  });

  it("navigates through sets and saves workout showing total weight lifted in modal", async () => {
    mockSearchParams = {
      programId: "1",
      workoutId: "1",
      workoutTitle: "Chest Day",
    };

    let component: any;
    await act(async () => {
      component = renderer.create(
        <GestureHandlerRootView>
          <ActiveWorkoutProvider>
            <CurrentLift totalSets={3} liftName="" desc="" />
          </ActiveWorkoutProvider>
        </GestureHandlerRootView>
      );
    });

    const instance = component.root;

    // Press right navigation button repeatedly to advance through all sets and exercises
    // Bench Press (2 sets @ 135 lbs × 5 reps = 1350 lbs volume)
    // Incline DB Press (2 sets @ 50 lbs × 8 reps = 800 lbs volume)
    // Total Volume = 1350 + 800 = 2,150 lbs

    const getRightNavButton = () => {
      const navButtons = instance.findAll(
        (node: any) =>
          node.props && node.props.hitSlop === 24 && typeof node.props.onPress === "function"
      );
      return navButtons[navButtons.length - 1];
    };

    // Set 1 -> Set 2 (Bench Press)
    await act(async () => {
      getRightNavButton().props.onPress();
    });

    // Set 2 -> Ex 2 Set 1 (Incline DB Press)
    await act(async () => {
      getRightNavButton().props.onPress();
    });

    // Ex 2 Set 1 -> Ex 2 Set 2
    await act(async () => {
      getRightNavButton().props.onPress();
    });

    // Ex 2 Set 2 -> Finish & Save Workout
    await act(async () => {
      getRightNavButton().props.onPress();
    });

    // Check that logWeight was called for exercises
    const { logWeight } = require("@/db/queries/weights");
    expect(logWeight).toHaveBeenCalled();

    // Verify summary modal displays Total Volume of 2,150 lbs
    const textElements = instance.findAllByType(Text);
    const textValues = textElements.map((t: any) =>
      Array.isArray(t.props.children)
        ? t.props.children.join("")
        : String(t.props.children ?? "")
    );

    expect(textValues).toContain("Workout Complete!");
    expect(textValues.some((txt: string) => txt.includes("2,150 lbs"))).toBe(true);
  });
  it("swipes horizontally between lifts without changing logged weights", async () => {
    mockSearchParams = {
      programId: "1",
      workoutId: "1",
      workoutTitle: "Chest Day",
    };

    let component: any;
    await act(async () => {
      component = renderer.create(
        <GestureHandlerRootView>
          <ActiveWorkoutProvider>
            <CurrentLift totalSets={3} liftName="" desc="" />
          </ActiveWorkoutProvider>
        </GestureHandlerRootView>
      );
    });

    const instance = component.root;
    const texts = () =>
      instance.findAllByType(Text).map((t: any) =>
        Array.isArray(t.props.children)
          ? t.props.children.join("")
          : String(t.props.children ?? "")
      );
    const weightInput = () => instance.findByType(TextInput);
    const swipe = async (translationX: number) => {
      await act(async () => {
        fireGestureHandler(getByGestureTestId("lift-swipe"), [
          { state: State.BEGAN, translationX: 0, velocityX: 0 },
          { state: State.ACTIVE, translationX: translationX / 2, velocityX: 0 },
          { state: State.END, translationX, velocityX: 0 },
        ]);
      });
      await waitForSwipeAnimation();
    };

    // Change Bench Press weight from 135 to 200
    await act(async () => {
      weightInput().props.onChangeText("200");
    });

    // Swipe left -> next lift
    await swipe(-120);
    expect(texts()).toContain("Incline Dumbbell Press");
    expect(String(weightInput().props.value)).toBe("50");

    // Swipe left on the last lift does nothing (doesn't finish the workout)
    await swipe(-120);
    expect(texts()).toContain("Incline Dumbbell Press");
    expect(texts()).not.toContain("Workout Complete!");

    // Swipe right -> back to Bench Press on its last set (like the back arrow)
    await swipe(120);
    expect(texts()).toContain("Bench Press");
    expect(String(weightInput().props.value)).toBe("135");

    // Back arrow to set 1 -> edited weight preserved
    const navButtons = instance.findAll(
      (node: any) =>
        node.props && node.props.hitSlop === 24 && typeof node.props.onPress === "function"
    );
    await act(async () => {
      navButtons[navButtons.length - 2].props.onPress(); // left nav arrow
    });
    expect(String(weightInput().props.value)).toBe("200");

    // Short drag below threshold doesn't change lift
    await swipe(-20);
    expect(texts()).toContain("Bench Press");
  });

  it("does not log lifts that were only swiped past (untouched)", async () => {
    mockSearchParams = {
      programId: "1",
      workoutId: "1",
      workoutTitle: "Chest Day",
    };

    let component: any;
    await act(async () => {
      component = renderer.create(
        <GestureHandlerRootView>
          <ActiveWorkoutProvider>
            <CurrentLift totalSets={3} liftName="" desc="" />
          </ActiveWorkoutProvider>
        </GestureHandlerRootView>
      );
    });

    const instance = component.root;
    const getRightNavButton = () => {
      const navButtons = instance.findAll(
        (node: any) =>
          node.props && node.props.hitSlop === 24 && typeof node.props.onPress === "function"
      );
      return navButtons[navButtons.length - 1];
    };

    // Swipe past Bench Press without editing anything
    await act(async () => {
      fireGestureHandler(getByGestureTestId("lift-swipe"), [
        { state: State.BEGAN, translationX: 0, velocityX: 0 },
        { state: State.ACTIVE, translationX: -60, velocityX: 0 },
        { state: State.END, translationX: -120, velocityX: 0 },
      ]);
    });
    await waitForSwipeAnimation();

    // Work through Incline DB Press with the arrows and finish
    await act(async () => {
      getRightNavButton().props.onPress();
    });
    await act(async () => {
      getRightNavButton().props.onPress();
    });

    const { logWeight } = require("@/db/queries/weights");
    const loggedIds = logWeight.mock.calls.map((c: any[]) => c[0]);
    expect(loggedIds).toEqual([102, 102]);
    expect(loggedIds).not.toContain(101);
  });

  describe("logging touched sets", () => {
    const renderWorkout = async () => {
      mockSearchParams = { programId: "1", workoutId: "1", workoutTitle: "Chest Day" };
      let component: any;
      await act(async () => {
        component = renderer.create(
          <GestureHandlerRootView>
            <ActiveWorkoutProvider>
              <CurrentLift totalSets={3} liftName="" desc="" />
            </ActiveWorkoutProvider>
          </GestureHandlerRootView>
        );
      });
      const instance = component.root;
      const navButtons = () =>
        instance.findAll(
          (node: any) =>
            node.props && node.props.hitSlop === 24 && typeof node.props.onPress === "function"
        );
      return {
        editWeight: (text: string) =>
          act(async () => {
            instance.findByType(TextInput).props.onChangeText(text);
          }),
        pressNext: () =>
          act(async () => {
            const buttons = navButtons();
            buttons[buttons.length - 1].props.onPress();
          }),
        swipe: async (translationX: number) => {
          await act(async () => {
            fireGestureHandler(getByGestureTestId("lift-swipe"), [
              { state: State.BEGAN, translationX: 0, velocityX: 0 },
              { state: State.ACTIVE, translationX: translationX / 2, velocityX: 0 },
              { state: State.END, translationX, velocityX: 0 },
            ]);
          });
          await waitForSwipeAnimation();
        },
        finishEarly: () =>
          act(async () => {
            await instance
              .find((node: any) => node.props && typeof node.props.onFinishWorkoutEarly === "function")
              .props.onFinishWorkoutEarly();
          }),
      };
    };
    const loggedCalls = () => require("@/db/queries/weights").logWeight.mock.calls;

    it("logs untouched sets of a worked lift as 0", async () => {
      const { editWeight, swipe, pressNext } = await renderWorkout();

      await editWeight("200"); // Bench set 1
      await swipe(-120); // skip Bench set 2
      await pressNext(); // Incline set 1 done
      await pressNext(); // Incline set 2 -> Finish

      expect(loggedCalls()).toEqual([
        [101, 200],
        [101, 0],
        [102, 50],
        [102, 50],
      ]);
    });

    it("finish early logs the current set even if its weight wasn't edited", async () => {
      const { finishEarly } = await renderWorkout();

      await finishEarly();

      expect(loggedCalls()).toEqual([
        [101, 135],
        [101, 0],
      ]);
    });

    it("finish early keeps edits on a later lift after swiping back", async () => {
      const { editWeight, swipe, finishEarly } = await renderWorkout();

      await swipe(-120); // to Incline set 1
      await editWeight("60");
      await swipe(120); // back to Bench (last set)
      await finishEarly();

      expect(loggedCalls()).toEqual([
        [101, 0],
        [101, 135],
        [102, 60],
        [102, 0],
      ]);
    });
  });
});
