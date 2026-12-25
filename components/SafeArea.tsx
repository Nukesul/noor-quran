import { View, type ViewProps } from 'react-native';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

const ALL: readonly Edge[] = ['top', 'right', 'bottom', 'left'];

/**
 * A screen with room left for the clock and the home bar. The view of the
 * library learns how much only after its first frame: every screen opened under
 * the clock and then jumped down. Here it is known from the start.
 */
export function SafeArea({ edges = ALL, style, ...rest }: ViewProps & { edges?: readonly Edge[] }) {
  const insets = useSafeAreaInsets();
  const room = (edge: Edge) => (edges.includes(edge) ? insets[edge] : 0);
  return (
    <View
      {...rest}
      style={[
        style,
        {
          paddingTop: room('top'),
          paddingRight: room('right'),
          paddingBottom: room('bottom'),
          paddingLeft: room('left'),
        },
      ]}
    />
  );
}
