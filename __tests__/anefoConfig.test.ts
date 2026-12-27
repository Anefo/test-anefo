import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
const { environments } = JSON.parse(read('anefo.json'));

test.each(Object.keys(environments))('%s in anefo.json is real', name => {
  const { envFile, android, ios } = environments[name];

  expect(read(envFile)).toContain(`APP_ENV=${name}\n`);
  expect(read('android/app/build.gradle')).toContain(
    `        ${android.flavor} {\n            dimension`,
  );
  expect(
    read(
      `ios/AnefoTestbed.xcodeproj/xcshareddata/xcschemes/${ios.scheme}.xcscheme`,
    ),
  ).toContain(`buildConfiguration = "${ios.configuration}"`);
});
