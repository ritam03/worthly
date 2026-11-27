import { StyleSheet } from 'react-native';
import { Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSnackbar } from '@/store/snackbar';
import { radius, spacing, useAppTheme } from '@/theme';

/** Height of the bottom tab bar, so the snackbar floats just above it. */
const TAB_BAR_CLEARANCE = 64;

/** The app-wide snackbar host (see src/store/snackbar.ts). Rendered once, in the root layout. */
export function AppSnackbar() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { current, hide } = useSnackbar();

  return (
    <Snackbar
      // A new key restarts the timer when a second message replaces the first
      key={current?.key}
      visible={current !== null}
      onDismiss={hide}
      duration={current?.actionLabel ? 5000 : 3000}
      wrapperStyle={{ bottom: insets.bottom + TAB_BAR_CLEARANCE }}
      style={[styles.snackbar, { backgroundColor: colors.inverseSurface }]}
      theme={{ colors: { inverseOnSurface: colors.inverseOnSurface } }}
      action={
        current?.actionLabel && current.onAction
          ? {
              label: current.actionLabel,
              textColor: colors.inversePrimary,
              onPress: () => {
                current.onAction?.();
                hide();
              },
            }
          : undefined
      }
    >
      {current?.text ?? ''}
    </Snackbar>
  );
}

const styles = StyleSheet.create({
  snackbar: { borderRadius: radius.card, marginHorizontal: spacing.lg },
});
