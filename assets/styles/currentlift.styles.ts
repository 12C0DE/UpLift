import { StyleSheet } from "react-native";

export const currentLiftStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
    alignSelf: "center",
    width: "100%",
    justifyContent: "space-evenly",
    paddingBottom: 36,
  },
  header: {
    minHeight: 84, // fits 2 lines of exerciseName so wrapping doesn't shift the layout; grows for large accessibility text
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  headerSpacer: {
    width: 8,
    backgroundColor: 'red'
  },
  headerContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  menuButton: {
    width: 16,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    color: "#f5f5f5",
  },
  descButton: {
    color: "#f5f5f5",
    marginLeft: 6,
    marginRight: 0,
  },
  exerciseName: {
    fontFamily: "BebasNeue",
    fontSize: 36,
    lineHeight: 42,
    textAlign: "center",
    color: "#f5f5f5",
    letterSpacing: 1.2,
    flexShrink: 1,
    marginLeft: 16,
  },
  weightSection: {
    padding: 16,
  },
  barbellContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  weightOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  weightText: {
    fontFamily: "BebasNeue",
    fontSize: 64,
    color: "#f9f9f9",
  },
  lastLift: {
    fontSize: 14,
    fontStyle: "italic",
    textAlign: "center",
    color: "#929292",
    marginTop: 8,
  },
  platesSection: {
    paddingHorizontal: 16,
    paddingVertical: 32,
    alignItems: "center",
  },
  platesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 24,
    maxWidth: 300,
  },
  liftHint: {
    position: "absolute",
    top: "40%",
    width: 110,
    alignItems: "center",
  },
  liftHintLeft: {
    left: 8,
  },
  liftHintRight: {
    right: 8,
  },
  liftHintLabel: {
    fontFamily: "BebasNeue",
    fontSize: 14,
    color: "#929292",
    letterSpacing: 1,
  },
  liftHintName: {
    fontFamily: "BebasNeue",
    fontSize: 22,
    lineHeight: 24,
    color: "#f5f5f5",
    textAlign: "center",
    letterSpacing: 0.8,
  },
  swipeHint: {
    textAlign: "center",
    color: "#929292",
    fontSize: 10,
    marginTop: 16,
    fontStyle: "italic",
  },
  nextLiftText: {
    fontFamily: "BebasNeue",
    fontSize: 22,
    color: "#f5f5f5",
    letterSpacing: 0.72,
  },
  setsRepsSection: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  setsContainer: {
    alignItems: "center",
    marginTop: 16,
  },
  sectionLabel: {
    fontFamily: "BebasNeue",
    fontSize: 32,
    color: "#f5f5f5",
    letterSpacing: 0.96,
  },
  setsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginTop: 8,
  },
  numberBox: {
    backgroundColor: "#262626",
    width: 44,
    height: 47,
    justifyContent: "center",
    alignItems: "center",
  },
  numberBoxCentered: {
    width: 48,
    height: 48,
    alignSelf: "center",
    marginTop: 8,
  },
  numberText: {
    fontFamily: "BebasNeue",
    fontSize: 36,
    color: "#f9f9f9",
  },
  ofText: {
    fontFamily: "BebasNeue",
    fontSize: 24,
    color: "#f5f5f5",
    letterSpacing: 0.72,
  },
  repsContainer: {
    alignItems: "center",
  },
  navContainer: {
    paddingHorizontal: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  navButton: {
    height: 80,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  weightsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  weightsStack: {
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
  },
});

export const currentLiftModalStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.85)",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 40,
  },
  backdropPressable: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    backgroundColor: "#121212",
    borderWidth: 1,
    borderColor: "#2f2f2f",
    padding: 20,
    maxHeight: "75%",
  },
  menuSheet: {
    backgroundColor: "#121212",
    borderWidth: 1,
    borderColor: "#2f2f2f",
    padding: 20,
    width: "100%",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sheetTitle: {
    fontFamily: "BebasNeue",
    fontSize: 28,
    color: "#f5f5f5",
    letterSpacing: 0.8,
  },
  menuHeaderSub: {
    color: "#9a9a9a",
    fontSize: 13,
    marginBottom: 16,
  },
  closeText: {
    color: "#9a9a9a",
    fontSize: 24,
    fontWeight: "bold",
    padding: 4,
  },
  backHeaderButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  backHeaderText: {
    color: "#f6a800",
    fontSize: 14,
    fontFamily: "BebasNeue",
  },
  sectionLabel: {
    color: "#d6d6d6",
    fontSize: 14,
    marginBottom: 12,
  },
  itemButton: {
    backgroundColor: "#1f1f1f",
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#333",
  },
  itemTitle: {
    color: "#f5f5f5",
    fontFamily: "BebasNeue",
    fontSize: 20,
    letterSpacing: 0.6,
  },
  itemSubtitle: {
    color: "#9a9a9a",
    fontSize: 13,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  lastLiftedText: {
    color: "#9a9a9a",
    fontSize: 12,
    fontStyle: "italic",
  },
  emptyText: {
    color: "#9a9a9a",
    textAlign: "center",
    marginTop: 16,
  },
  errorText: {
    color: "#ff8a8a",
    marginBottom: 12,
  },
  /* Options Cards */
  optionCard: {
    backgroundColor: "#1f1f1f",
    padding: 14,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#333",
  },
  optionCardDisabled: {
    opacity: 0.5,
  },
  optionIconBox: {
    width: 42,
    height: 42,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  optionTextContent: {
    flex: 1,
  },
  optionTitle: {
    fontFamily: "BebasNeue",
    fontSize: 20,
    color: "#f5f5f5",
    letterSpacing: 0.6,
  },
  optionSub: {
    fontSize: 12,
    color: "#9a9a9a",
    marginTop: 2,
  },
  runningBadge: {
    backgroundColor: "#f6a800",
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  runningBadgeText: {
    color: "#0a0a0a",
    fontFamily: "BebasNeue",
    fontSize: 14,
  },
  /* Rest Timer Styles */
  timerDisplayBox: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1a1a1a",
    paddingVertical: 20,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#2f2f2f",
  },
  timerReadout: {
    fontFamily: "BebasNeue",
    fontSize: 64,
    color: "#ffffff",
    letterSpacing: 2,
  },
  timerStatusText: {
    color: "#9a9a9a",
    fontSize: 13,
    marginTop: 4,
  },
  timerPresetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-evenly",
    alignItems: "center",
    gap: 16,
    marginBottom: 16,
    marginHorizontal: 16,
  },
  presetBtn: {
    backgroundColor: "#1f1f1f",
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: "#333",
  },
  presetBtnActive: {
    backgroundColor: "#f6a800",
    borderColor: "#f6a800",
  },
  presetBtnText: {
    fontFamily: "BebasNeue",
    textTransform: 'lowercase',
    fontSize: 28,
    color: "#d6d6d6",
  },
  presetBtnTextActive: {
    color: "#0a0a0a",
  },
  timerControlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    marginTop: 8,
  },
  timerSecondaryBtn: {
    backgroundColor: "#262626",
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  secondaryBtnText: {
    fontFamily: "BebasNeue",
    fontSize: 16,
    color: "#f5f5f5",
  },
  timerResetBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#262626",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16
  },
  timerMainPlayBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#f6a800",
    justifyContent: "center",
    alignItems: "center",
  },
  /* Finish Confirmation Styles */
  confirmBox: {
    alignItems: "center",
    paddingVertical: 10,
    justifyContent: 'space-between',
    gap: 8
  },
  warningIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255, 82, 82, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  confirmHeading: {
    fontFamily: "BebasNeue",
    fontSize: 26,
    color: "#f5f5f5",
    marginBottom: 8,
  },
  confirmDescription: {
    color: "#9a9a9a",
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 12,
    lineHeight: 20,
    // paddingTop: 8
  },
  confirmActionsRow: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  confirmCancelBtn: {
    flex: 1,
    backgroundColor: "#262626",
    paddingVertical: 14,
    alignItems: "center",
  },
  confirmCancelText: {
    fontFamily: "BebasNeue",
    fontSize: 18,
    color: "#f5f5f5",
  },
  confirmFinishBtn: {
    flex: 1,
    backgroundColor: "#ff5252",
    paddingVertical: 14,
    alignItems: "center",
  },
  confirmFinishText: {
    fontFamily: "BebasNeue",
    fontSize: 18,
    color: "#ffffff",
  },
});

