import { Skia } from '@shopify/react-native-skia';
import AnefoNative from 'anefo-native';
import { Image } from 'react-native';
import Config from 'react-native-config';
import * as DeviceInfo from 'react-native-device-info';
import { createMMKV } from 'react-native-mmkv';
import { runOnUISync } from 'react-native-worklets';
import { Check, expectEqual, runCheck } from './report';

const ENVIRONMENT_BY_APP_ID: Record<string, string> = {
  'dev.anefo.testbed.development': 'development',
  'dev.anefo.testbed.staging': 'staging',
  'dev.anefo.testbed': 'production',
};

export function runChecks(): Check[] {
  return [
    runCheck('Env file matches the app id', () =>
      expectEqual(
        Config.APP_ENV,
        ENVIRONMENT_BY_APP_ID[DeviceInfo.getBundleId()],
      ),
    ),
    runCheck('patch-package patch applied', () =>
      expectEqual((DeviceInfo as Record<string, unknown>).ANEFO_PATCHED, true),
    ),
    runCheck('Local TurboModule', () =>
      expectEqual(AnefoNative.multiply(6, 7), 42),
    ),
    runCheck('MMKV storage (Nitro, C++)', () => {
      const storage = createMMKV();
      storage.set('check', 'stored');
      return expectEqual(storage.getString('check'), 'stored');
    }),
    runCheck('Worklets babel plugin and UI runtime', () =>
      expectEqual(
        runOnUISync(() => {
          'worklet';
          return 21 * 2;
        }),
        42,
      ),
    ),
    runCheck('Skia prebuilt binaries', () => {
      const surface = Skia.Surface.Make(8, 8);
      return expectEqual(surface?.makeImageSnapshot().width(), 8);
    }),
    runCheck('Bundled image asset', () =>
      expectEqual(
        (Image.resolveAssetSource(require('../assets/logo.png'))?.width ?? 0) >
          0,
        true,
      ),
    ),
    runCheck('Hermes engine', () =>
      expectEqual('HermesInternal' in globalThis, true),
    ),
  ];
}
