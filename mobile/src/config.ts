import { Platform } from 'react-native';

const DEV_URL = Platform.OS === 'web'
  ? 'http://localhost:3000/api/v1'
  : 'http://192.168.1.36:3000/api/v1';

const PROD_URL = 'https://olove-martinis-production.up.railway.app/api/v1';

export const API_URL = __DEV__ ? DEV_URL : PROD_URL;
