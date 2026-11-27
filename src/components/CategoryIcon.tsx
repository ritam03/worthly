import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { tint, type IconName } from '@/theme/categories';

type Props = { icon: string; color: string; size?: number; muted?: boolean };

/** Rounded tile in the category's color: the visual identity of a category everywhere. */
export function CategoryIcon({ icon, color, size = 40, muted = false }: Props) {
  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: size * 0.32,
          backgroundColor: tint(color, muted ? 0.08 : 0.16),
          opacity: muted ? 0.6 : 1,
        },
      ]}
    >
      <MaterialCommunityIcons name={icon as IconName} size={size * 0.55} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
});
