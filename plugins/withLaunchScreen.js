const fs = require('node:fs');
const path = require('node:path');
const {
  AndroidConfig,
  CodeGenerator,
  withAndroidColors,
  withAndroidStyles,
  withDangerousMod,
  withMainActivity,
} = require('expo/config-plugins');

/** The green of the icon. */
const COLOR = '#2E4A39';
/** The star of the icon; what is around it is transparent. */
const STAR = 'assets/launch-star.png';

/** The star as large as Android 12 draws it, so nothing moves when its own picture goes away. */
const SCREEN = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item android:drawable="@color/splashscreen_background" />
  <item
    android:drawable="@drawable/launch_star"
    android:gravity="center"
    android:width="288dp"
    android:height="288dp" />
</layer-list>
`;

/**
 * Android 12 fades its star out and only then shows our window, where the same
 * star stands: it would go out and light up again. Taken away at once, it does not blink.
 */
const NO_BLINK = `    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      splashScreen.setOnExitAnimationListener { it.remove() }
    }`;

/**
 * What is seen while the app starts: the star of its icon on its own green, the
 * same on every Android, until the first screen is there.
 *
 * Left alone, Android 12 and later show the icon on white and then an empty
 * white window, which blinds at night; Android 7 to 11 show the placeholder of
 * the Expo template, circles on a grid, stretched over the whole screen.
 */
module.exports = function withLaunchScreen(config) {
  config = withAndroidColors(config, (result) => {
    result.modResults = AndroidConfig.Colors.assignColorValue(result.modResults, {
      name: 'splashscreen_background',
      value: COLOR,
    });
    return result;
  });

  config = withAndroidStyles(config, (result) => {
    const set = (parent, name, value) => {
      result.modResults = AndroidConfig.Styles.assignStylesValue(result.modResults, {
        add: true,
        parent,
        name,
        value,
      });
    };
    const app = AndroidConfig.Styles.getAppThemeGroup();
    const launch = { name: 'Theme.App.SplashScreen', parent: 'AppTheme' };
    for (const theme of [app, launch]) {
      set(theme, 'android:windowBackground', '@drawable/launch_screen');
      // The clock and the battery are light on the green; the app then sets its own.
      set(theme, 'android:windowLightStatusBar', 'false');
    }
    set(launch, 'android:windowSplashScreenBackground', '@color/splashscreen_background');
    set(launch, 'android:windowSplashScreenAnimatedIcon', '@drawable/launch_star');
    return result;
  });

  config = withMainActivity(config, (result) => {
    result.modResults.contents = CodeGenerator.mergeContents({
      src: result.modResults.contents,
      tag: 'launch-screen',
      comment: '    //',
      anchor: /super\.onCreate\(null\)/,
      offset: 1,
      newSrc: NO_BLINK,
    }).contents;
    return result;
  });

  return withDangerousMod(config, [
    'android',
    (result) => {
      const { projectRoot, platformProjectRoot } = result.modRequest;
      const res = path.join(platformProjectRoot, 'app/src/main/res');
      fs.mkdirSync(path.join(res, 'drawable'), { recursive: true });
      fs.mkdirSync(path.join(res, 'drawable-nodpi'), { recursive: true });
      fs.writeFileSync(path.join(res, 'drawable/launch_screen.xml'), SCREEN);
      fs.copyFileSync(
        path.join(projectRoot, STAR),
        path.join(res, 'drawable-nodpi/launch_star.png'),
      );
      return result;
    },
  ]);
};
