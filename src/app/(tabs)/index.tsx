import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { FAB } from 'react-native-paper';

import { PlaceholderScreen } from '@/components/PlaceholderScreen';
import { spacing } from '@/theme';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <PlaceholderScreen title="Home" subtitle="Today's summary is coming in Slice 5" />
      <FAB
        icon="plus"
        style={styles.fab}
        accessibilityLabel="Add entry"
        onPress={() => router.push('/add/money')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
  },
});
