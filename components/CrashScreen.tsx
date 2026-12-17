import { reloadAppAsync } from 'expo';
import { Component, type ReactNode } from 'react';
import { Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { ownBuild } from '../services/update/update';
import { errorReport } from '../services/errors/errorReport';

/** The screen the person was on, for the report. Set by the app as it navigates. */
let lastScreen = 'start';
export function noteScreen(name: string) {
  lastScreen = name;
}

/** Russian unless the phone says otherwise: this screen cannot rely on the app's own settings. */
const TEXT = {
  title: 'Что-то пошло не так',
  body: 'Приложение споткнулось. Твой прогресс сохранён. Перезапусти — обычно этого хватает. Если повторится, отправь описание разработчику.',
  restart: 'Перезапустить',
  send: 'Отправить описание',
};

/**
 * Catches a crash anywhere below it and shows a calm page instead of a blank
 * screen, with a restart and a short report to send by any messenger.
 */
export class CrashBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state: { error: unknown } = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  private report() {
    return errorReport(this.state.error, {
      build: ownBuild(process.env.EXPO_PUBLIC_BUILD_NUMBER),
      platform: Platform.OS,
      screen: lastScreen,
    });
  }

  private restart = () => {
    if (Platform.OS === 'web') window.location.reload();
    else void reloadAppAsync('Restart after a crash').catch(() => this.setState({ error: null }));
  };

  private send = () => {
    void Share.share({ message: this.report() }).catch(() => undefined);
  };

  render() {
    if (this.state.error === null) return this.props.children;
    return (
      <View style={styles.page}>
        <Text style={styles.title}>{TEXT.title}</Text>
        <Text style={styles.body}>{TEXT.body}</Text>
        <Pressable onPress={this.restart} accessibilityRole="button" style={styles.primary}>
          <Text style={styles.primaryText}>{TEXT.restart}</Text>
        </Pressable>
        <Pressable onPress={this.send} accessibilityRole="button" style={styles.secondary}>
          <Text style={styles.secondaryText}>{TEXT.send}</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    justifyContent: 'center',
    padding: 28,
    rowGap: 14,
    backgroundColor: '#F4EEE2',
  },
  title: { fontSize: 26, fontWeight: '700', color: '#2B2620' },
  body: { fontSize: 16, lineHeight: 23, color: '#5C564C' },
  primary: {
    minHeight: 52,
    borderRadius: 26,
    backgroundColor: '#5E7F57',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryText: { fontSize: 17, fontWeight: '600', color: '#FFFFFF' },
  secondary: {
    minHeight: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: '#CFC6B4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { fontSize: 16, color: '#2B2620' },
});
