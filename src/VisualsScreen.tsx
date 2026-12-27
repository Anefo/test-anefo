import { Canvas, Circle } from '@shopify/react-native-skia';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Rect } from 'react-native-svg';

/** Native views that can only be checked by looking at them. */
export function VisualsScreen() {
  const x = useSharedValue(0);
  const pan = usePanGesture({
    onUpdate: event => {
      'worklet';
      x.value = event.translationX;
    },
    onDeactivate: () => {
      'worklet';
      x.value = withSpring(0);
    },
  });
  const box = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  return (
    <View style={styles.content}>
      <Text>SVG: a blue square</Text>
      <Svg width={80} height={80}>
        <Rect width={80} height={80} fill="#1f6feb" />
      </Svg>
      <Text>Skia: a green circle</Text>
      <Canvas style={styles.canvas}>
        <Circle cx={40} cy={40} r={40} color="#2da44e" />
      </Canvas>
      <Text>Gestures and Reanimated: drag the box and it springs back</Text>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.box, box]} />
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  canvas: { width: 80, height: 80 },
  box: { width: 80, height: 80, backgroundColor: '#bf3989' },
});
