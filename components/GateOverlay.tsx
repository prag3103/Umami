import React, { useEffect } from "react";
import { Dimensions, StyleSheet, View } from "react-native";
import Animated, {
    Easing,
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withTiming,
} from "react-native-reanimated";

const { width, height } = Dimensions.get("window");

interface GateOverlayProps {
  onAnimationComplete?: () => void;
}

export default function GateOverlay({ onAnimationComplete }: GateOverlayProps) {
  const leftGateX = useSharedValue(0);
  const rightGateX = useSharedValue(0);
  const cameraScale = useSharedValue(1);
  const globalOpacity = useSharedValue(1);

  useEffect(() => {
    // --- RESET VALUES ON MOUNT ---
    leftGateX.value = 0;
    rightGateX.value = 0;
    cameraScale.value = 1;
    globalOpacity.value = 1;

    // 1. "Camera" zoom - everything scales up to simulate moving forward
    cameraScale.value = withTiming(2.2, {
      duration: 3000,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });

    // 2. Gates slide open after a delay
    leftGateX.value = withDelay(
      500,
      withTiming(-width * 0.6, {
        duration: 2000,
        easing: Easing.out(Easing.exp),
      }),
    );

    rightGateX.value = withDelay(
      500,
      withTiming(width * 0.6, {
        duration: 2000,
        easing: Easing.out(Easing.exp),
      }),
    );

    // 3. Fade out the whole group and unmount
    globalOpacity.value = withDelay(
      2200,
      withTiming(0, { duration: 800 }, () => {
        if (onAnimationComplete) {
          runOnJS(onAnimationComplete)();
        }
      }),
    );
  }, []);

  const cameraStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cameraScale.value }],
  }));

  const leftGateStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: leftGateX.value }],
  }));

  const rightGateStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: rightGateX.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.fullScreenContainer, { opacity: globalOpacity.value }]}
    >
      <Animated.View style={[styles.zoomWrapper, cameraStyle]}>
        <View style={styles.gatesContainer}>
          <Animated.Image
            source={require("../assets/images/left_gate.png")}
            style={[styles.gateHalf, leftGateStyle]}
          />
          <Animated.Image
            source={require("../assets/images/right_gate.png")}
            style={[styles.gateHalf, rightGateStyle]}
          />
        </View>

        <Animated.Image
          source={require("../assets/images/main_gate_layout.png")}
          style={styles.frame}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fullScreenContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    backgroundColor: "#FFFDE1",
    justifyContent: "center",
    alignItems: "center",
  },
  zoomWrapper: {
    width: width,
    height: height,
    justifyContent: "center",
    alignItems: "center",
  },
  gatesContainer: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
    zIndex: 1,
  },
  gateHalf: {
    width: width / 2,
    height: height,
    resizeMode: "cover",
  },
  frame: {
    ...StyleSheet.absoluteFillObject,
    width: width,
    height: height,
    resizeMode: "cover",
    zIndex: 2,
  },
});
