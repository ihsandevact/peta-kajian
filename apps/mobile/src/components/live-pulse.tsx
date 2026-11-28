import { motion } from '@peta-kajian/ui-tokens';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

/** Pulsing red dot for "live" badges. Runs on the UI thread; respects reduce motion. */
export function LivePulse() {
  const pulse = useSharedValue(0);

  useEffect(() => {
    const [x1, y1, x2, y2] = motion.easing.standard;
    pulse.value = withRepeat(
      withTiming(1, {
        duration: motion.duration.slow * 3,
        easing: Easing.bezier(x1, y1, x2, y2),
        reduceMotion: ReduceMotion.System,
      }),
      -1,
      true,
    );
  }, [pulse]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.6 * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 1.2 }],
  }));

  // NativeWind className is not applied to Animated.View here, so the animated
  // wrapper only carries transform/opacity and plain Views draw the dot.
  return (
    <View className="h-2.5 w-2.5" testID="live-pulse">
      <Animated.View style={[StyleSheet.absoluteFill, ringStyle]}>
        <View className="flex-1 rounded-full bg-destructive" />
      </Animated.View>
      <View className="flex-1 rounded-full bg-destructive" />
    </View>
  );
}
