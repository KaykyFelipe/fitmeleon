import * as Device from 'expo-device';
import { Platform } from 'react-native';

/** Android de entrada, com até 4 GB de memória: a placa de vídeo dele não dá conta de desfocar a tela enquanto ela se mexe. */
export const MODEST = Platform.OS === 'android' && (Device.totalMemory ?? Infinity) < 4.3e9;
