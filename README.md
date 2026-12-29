# anefo-testbed

A bare React Native app for testing [Anefo](https://github.com/Anefo). It checks itself when it
starts, and it can make broken or unusual copies of itself.

## Environments

`anefo.json` describes three environments. All values in the env files are fake.

| Environment | Android variant | iOS scheme | iOS configuration | App id |
|---|---|---|---|---|
| development | `developmentDebug` | AnefoTestbed Development | Debug-Development | `dev.anefo.testbed.development` |
| staging | `stagingRelease` | AnefoTestbed Staging | Release-Staging | `dev.anefo.testbed.staging` |
| production | `productionRelease` | AnefoTestbed Production | Release-Production | `dev.anefo.testbed` |

The scheme names contain a space on purpose. On iOS each app also contains a notification
extension, with `.notifications` added to the app id, so signing needs two profiles.

## Did the build work?

When the app starts it shows its checks and logs one line:

```
ANEFO_TESTBED_RESULT {"status":"pass","environment":"staging","passed":8,"failed":[]}
```

```sh
# Android
adb logcat -d | grep ANEFO_TESTBED_RESULT

# iOS simulator
xcrun simctl spawn booted log show --last 5m --info --predicate 'eventMessage CONTAINS "ANEFO_TESTBED_RESULT"'
```

Every env file has a `LEAK_CANARY`. If a build log contains `canary-`, env values leaked into it.
On iOS, `react-native-config` prints them itself, so the build tool has to hide them.

## What each library tests

| Library | What can go wrong in a build |
|---|---|
| react-native-config | The wrong env file. The app then says `fallback` |
| modules/anefo-native | Codegen, Kotlin and Objective-C++ in a local package |
| react-native-reanimated, worklets | C++ and a Babel plugin |
| react-native-mmkv, nitro-modules | C++ and Swift together |
| @shopify/react-native-skia | Large prebuilt binaries |
| react-native-permissions | Extra setup in the Podfile |
| patch-package | `postinstall` scripts |
| svg, screens, gesture-handler | Native views |

## Scenarios

```sh
npm run scenario                          # list them all
npm run scenario -- pnpm                  # make one in a temporary folder
npm run --silent scenario -- pnpm --out ~/anefo-tests
```

The last line of the output is JSON with the `project` path to give to the build tool, the
`platforms` it is about, and what to `expect`:

| Expect | Meaning |
|---|---|
| `build` | The build works and the app reports `pass` |
| `reject` | The tool should stop before building, with a clear message |
| `fail` | The build starts and must be reported as failed |
| `crash` | The build works but the app crashes when it starts |
| `wrong` | The build works but the app reports `fail` |

This folder is never changed. To add a scenario, edit `scenarios/scenarios.mjs`.

## Android signing

Release builds use the debug key unless these are set, as environment variables or Gradle
properties: `ANEFO_KEYSTORE_FILE`, `ANEFO_KEYSTORE_PASSWORD`, `ANEFO_KEY_ALIAS`,
`ANEFO_KEY_PASSWORD`. Set `ANEFO_REQUIRE_SIGNING=true` to fail instead of using the debug key.

## Development

```sh
npm install
(bundle install && cd ios && bundle exec pod install)
npm run android
npm run ios
npm test && npm run typecheck && npm run lint
```
