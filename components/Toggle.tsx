import { Switch, type SwitchProps } from 'react-native';

import { useColors } from '../theme';

/** A switch whose knob is seen in every theme, on and off. */
export function Toggle(props: Omit<SwitchProps, 'trackColor' | 'thumbColor'>) {
  const colors = useColors();
  return (
    <Switch
      {...props}
      trackColor={{ false: colors.divider, true: colors.accent }}
      thumbColor={props.value ? colors.onAccent : colors.textSecondary}
    />
  );
}
