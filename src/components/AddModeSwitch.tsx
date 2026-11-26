import { router } from 'expo-router';
import { SegmentedButtons } from 'react-native-paper';

type Mode = 'money' | 'time';

/** Money | Time switch at the top of the add sheet. Swaps the modal route in place. */
export function AddModeSwitch({ value }: { value: Mode }) {
  return (
    <SegmentedButtons
      value={value}
      onValueChange={(next) => {
        if (next !== value) router.replace(next === 'money' ? '/add/money' : '/add/time');
      }}
      buttons={[
        { value: 'money', label: 'Money', icon: 'cash' },
        { value: 'time', label: 'Time', icon: 'clock-outline' },
      ]}
    />
  );
}
