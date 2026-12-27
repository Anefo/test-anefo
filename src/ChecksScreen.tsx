import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import {
  Button,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Config from 'react-native-config';
import * as DeviceInfo from 'react-native-device-info';
import { PERMISSIONS, request } from 'react-native-permissions';
import type { Screens } from '../App';
import { runChecks } from './checks';
import { toLogLine } from './report';

export function ChecksScreen({
  navigation,
}: NativeStackScreenProps<Screens, 'Checks'>) {
  const [checks] = useState(runChecks);
  const [camera, setCamera] = useState('not asked');

  useEffect(() => {
    console.log(toLogLine(Config.APP_ENV ?? 'none', checks));
  }, [checks]);

  const askForCamera = async () => {
    const permission = Platform.select({
      ios: PERMISSIONS.IOS.CAMERA,
      default: PERMISSIONS.ANDROID.CAMERA,
    });
    setCamera(await request(permission));
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Image source={require('../assets/logo.png')} style={styles.logo} />
      <Text testID="environment" style={styles.title}>
        {Config.APP_ENV}
      </Text>
      <Text testID="build">
        {DeviceInfo.getBundleId()} {DeviceInfo.getVersion()} (
        {DeviceInfo.getBuildNumber()}) {__DEV__ ? 'debug' : 'release'}
      </Text>
      {checks.map(check => (
        <View key={check.name} style={styles.row}>
          <Text style={check.ok ? styles.pass : styles.fail}>
            {check.ok ? 'PASS' : 'FAIL'}
          </Text>
          <View style={styles.grow}>
            <Text style={styles.name}>{check.name}</Text>
            <Text>{check.detail}</Text>
          </View>
        </View>
      ))}
      <Button
        testID="open-visuals"
        title="Open visual checks"
        onPress={() => navigation.navigate('Visuals')}
      />
      <Button title={`Camera permission: ${camera}`} onPress={askForCamera} />
      <Button
        testID="crash"
        color="#b3261e"
        title="Crash the app"
        onPress={() => {
          throw new Error('ANEFO_TESTBED_CRASH');
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  logo: { width: 48, height: 48 },
  title: { fontSize: 28, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 12 },
  grow: { flex: 1 },
  name: { fontWeight: '600' },
  pass: { color: '#146c2e', fontWeight: '700' },
  fail: { color: '#b3261e', fontWeight: '700' },
});
