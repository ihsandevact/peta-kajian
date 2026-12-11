import { useColorScheme } from 'nativewind';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LivePulse } from '@/components/live-pulse';

// Temporary scaffold screen (T9): proves the shared tokens, NativeWind and
// Reanimated work together. The real tabs replace it in T10.
export default function ScaffoldScreen() {
  const { colorScheme, toggleColorScheme } = useColorScheme();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 gap-4 px-4 pt-6">
        <Text className="text-2xl font-bold text-foreground">Peta Kajian</Text>
        <Text className="text-base text-muted-foreground">
          Kerangka aplikasi mobile — warna dari @peta-kajian/ui-tokens.
        </Text>

        <View className="gap-3 rounded-lg border border-border bg-card p-4">
          <View className="flex-row items-center gap-2">
            <LivePulse />
            <Text className="text-sm font-semibold text-destructive">LIVE SEKARANG</Text>
          </View>
          <Text className="text-lg font-semibold text-card-foreground">Kajian Tauhid</Text>
          <Text className="text-sm text-muted-foreground">Masjid Istiqlal · 09.00 WIB</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={toggleColorScheme}
          className="items-center rounded-lg bg-primary px-4 py-3 active:opacity-80"
        >
          <Text className="font-semibold text-primary-foreground">
            Mode {colorScheme === 'dark' ? 'terang' : 'gelap'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
