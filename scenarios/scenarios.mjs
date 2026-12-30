// Each scenario changes a fresh copy of the app. `expect` says what a build tool should do with it:
//   build   the build works and the app reports status "pass"
//   reject  the tool should stop before building, with a clear message
//   fail    the build starts and must be reported as failed
//   crash   the build works, but the app crashes when it starts
//   wrong   the build works, but the app reports status "fail"
// `platforms` is there only when the scenario is about one platform.

const LOCK_COMMANDS = {
  npm: 'npm install --package-lock-only --ignore-scripts',
  yarn: 'npx --yes yarn@1.22.22 install --ignore-scripts',
  pnpm: 'pnpm install --lockfile-only --ignore-scripts',
  bun: 'bun install --lockfile-only --ignore-scripts',
};

function usePackageManager(app, manager) {
  app.remove('package-lock.json');
  app.editJson('anefo.json', config => {
    config.packageManager = manager;
  });
  app.run(LOCK_COMMANDS[manager]);
  app.remove('node_modules');
}

export const scenarios = {
  // Package managers and folder layouts
  npm: {
    about: 'The app as it is, with package-lock.json',
    expect: 'build',
    apply() {},
  },
  yarn: {
    about: 'Yarn 1 with yarn.lock',
    expect: 'build',
    apply: app => usePackageManager(app, 'yarn'),
  },
  pnpm: {
    about: 'pnpm, where packages are symlinks and not hoisted',
    expect: 'build',
    apply: app => usePackageManager(app, 'pnpm'),
  },
  bun: {
    about: 'Bun with bun.lock',
    expect: 'build',
    apply: app => usePackageManager(app, 'bun'),
  },
  monorepo: {
    about:
      'Yarn 1 workspace: the app is in apps/mobile, yarn.lock is at the top',
    expect: 'build',
    app: 'apps/mobile',
    apply(app, repo) {
      app.remove('package-lock.json');
      app.editJson('anefo.json', config => {
        config.packageManager = 'yarn';
      });
      // Yarn puts the packages at the top, so they have to be patched there.
      repo.move('apps/mobile/patches', 'patches');
      app.editJson('package.json', pkg => {
        delete pkg.scripts.postinstall;
      });
      app.write(
        'metro.config.js',
        `const path = require('node:path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

module.exports = mergeConfig(getDefaultConfig(__dirname), {
  watchFolders: [path.resolve(__dirname, '../..')],
});
`,
      );
      repo.write(
        'package.json',
        `${JSON.stringify(
          {
            name: 'monorepo',
            private: true,
            workspaces: ['apps/*'],
            scripts: { postinstall: 'patch-package --error-on-fail' },
          },
          null,
          2,
        )}\n`,
      );
      repo.write('.gitignore', 'node_modules/\n');
      repo.run(LOCK_COMMANDS.yarn);
      repo.remove('node_modules');
      app.remove('node_modules');
    },
  },
  'space-in-path': {
    about: 'The app folder has a space in its name',
    expect: 'build',
    folder: 'my app',
    apply() {},
  },
  'no-lockfile': {
    about: 'No lockfile anywhere in the repo',
    expect: 'reject',
    apply: app => app.remove('package-lock.json'),
  },
  'two-lockfiles': {
    about: 'package-lock.json next to yarn.lock',
    expect: 'reject',
    apply: app => app.write('yarn.lock', ''),
  },

  // anefo.json
  'config-missing': {
    about: 'No anefo.json',
    expect: 'reject',
    apply: app => app.remove('anefo.json'),
  },
  'config-not-json': {
    about: 'anefo.json is cut off in the middle',
    expect: 'reject',
    apply: app => app.write('anefo.json', '{ "packageManager": "npm", '),
  },
  'config-unknown-key': {
    about: 'anefo.json has a key the schema does not allow',
    expect: 'reject',
    apply: app =>
      app.editJson('anefo.json', config => {
        config.packageManger = 'npm';
      }),
  },
  'config-wrong-manager': {
    about: 'anefo.json says yarn but the lockfile is from npm',
    expect: 'reject',
    apply: app =>
      app.editJson('anefo.json', config => {
        config.packageManager = 'yarn';
      }),
  },
  'env-file-missing': {
    about:
      'The env file is missing. Gradle builds without any env values, Xcode uses .env',
    expect: 'reject',
    apply: app => app.remove('.env.staging'),
  },
  'flavor-missing': {
    about: 'anefo.json names an Android flavor that does not exist',
    expect: 'reject',
    platforms: ['android'],
    apply: app =>
      app.editJson('anefo.json', config => {
        config.environments.staging.android.flavor = 'qa';
      }),
  },
  'scheme-missing': {
    about: 'anefo.json names an iOS scheme that does not exist',
    expect: 'reject',
    platforms: ['ios'],
    apply: app =>
      app.editJson('anefo.json', config => {
        config.environments.staging.ios.scheme = 'QA';
      }),
  },

  // Failures in each build step
  'fail-lockfile-outdated': {
    about: 'package.json asks for a package the lockfile does not have',
    expect: 'fail',
    apply: app =>
      app.editJson('package.json', pkg => {
        pkg.dependencies['left-pad'] = '1.3.0';
      }),
  },
  'fail-postinstall': {
    about: 'A patch no longer applies, so postinstall fails',
    expect: 'fail',
    apply: app =>
      app.replace(
        'patches/react-native-device-info+15.0.2.patch',
        ' export default DeviceInfo;',
        ' export default SomethingElse;',
      ),
  },
  'fail-js-syntax': {
    about: 'A syntax error in App.tsx',
    expect: 'fail',
    apply: app => app.append('App.tsx', '\nconst broken = ;\n'),
  },
  'fail-js-import': {
    about: 'An import of a file that does not exist',
    expect: 'fail',
    apply: app => app.append('App.tsx', "\nimport './src/missing';\n"),
  },
  'fail-kotlin': {
    about: 'A Kotlin compile error in the local module',
    expect: 'fail',
    platforms: ['android'],
    apply: app =>
      app.append(
        'modules/anefo-native/android/src/main/java/dev/anefo/nativemodule/AnefoNativeModule.kt',
        '\nval broken: Int = "text"\n',
      ),
  },
  'fail-gradle-dependency': {
    about: 'A Maven package that does not exist',
    expect: 'fail',
    platforms: ['android'],
    apply: app =>
      app.append(
        'android/app/build.gradle',
        '\ndependencies { implementation("dev.anefo:does-not-exist:1.0.0") }\n',
      ),
  },
  'fail-android-memory': {
    about: 'Gradle gets too little memory',
    expect: 'fail',
    platforms: ['android'],
    apply: app =>
      app.replace(
        'android/gradle.properties',
        '-Xmx2048m -XX:MaxMetaspaceSize=1024m',
        '-Xmx128m -XX:MaxMetaspaceSize=128m',
      ),
  },
  'fail-android-signing': {
    about: 'Release signing is required but no keystore is given',
    expect: 'fail',
    platforms: ['android'],
    apply: app =>
      app.append('android/gradle.properties', '\nANEFO_REQUIRE_SIGNING=true\n'),
  },
  'fail-swift': {
    about: 'A Swift compile error in the app',
    expect: 'fail',
    platforms: ['ios'],
    apply: app =>
      app.append(
        'ios/AnefoTestbed/AppDelegate.swift',
        '\nlet broken: Int = "text"\n',
      ),
  },
  'fail-pod-install': {
    about: 'A pod that does not exist',
    expect: 'fail',
    platforms: ['ios'],
    apply: app =>
      app.replace(
        'ios/Podfile',
        '  config = use_native_modules!',
        "  pod 'AnefoDoesNotExist'\n  config = use_native_modules!",
      ),
  },

  // Builds that work but are not right
  'warn-types': {
    about: 'A TypeScript error. Metro ignores types, so the build still works',
    expect: 'build',
    apply: app =>
      app.append('App.tsx', "\nexport const wrong: number = 'text';\n"),
  },
  'crash-on-start': {
    about: 'The app throws before the first screen',
    expect: 'crash',
    apply: app =>
      app.append('index.js', "\nthrow new Error('ANEFO_TESTBED_CRASH');\n"),
  },
  'patch-skipped': {
    about: 'postinstall never applied the patch, so one check fails',
    expect: 'wrong',
    apply: app =>
      app.editJson('package.json', pkg => {
        delete pkg.scripts.postinstall;
      }),
  },
};
