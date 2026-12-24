/**
 * app.json with the build's own number put in: CI sets EXPO_PUBLIC_BUILD_NUMBER.
 * Android refuses to put an older versionCode over a newer one, and the phone's
 * settings show the same "1.0.66" as the app does.
 */
module.exports = ({ config }) => {
  const build = Number(process.env.EXPO_PUBLIC_BUILD_NUMBER);
  if (!Number.isInteger(build) || build <= 0) return config;
  return {
    ...config,
    version: config.version.replace(/\d+$/, String(build)),
    android: { ...config.android, versionCode: build },
  };
};
