const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

/**
 * Switches off GWP-ASan, Android's random search for memory errors.
 *
 * Since Android 14 the system turns it on by itself in about one start of an app
 * in a hundred. It walks the call stack of the allocations it samples, but
 * Hermes compiles animation worklets on a separate stack, where the walk can run
 * off the end. The JS thread then waits for itself, holding the lock the main
 * thread needs, and the app stands still: "NoorQuran isn't responding".
 */
module.exports = function withoutGwpAsan(config) {
  return withAndroidManifest(config, (result) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(result.modResults);
    app.$['android:gwpAsanMode'] = 'never';
    return result;
  });
};
