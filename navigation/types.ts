import type { AiSpec } from '../lib/types';

export type RootStackParamList = {
  AuthEmail: undefined;
  AuthOtp: { email: string };
  MyRequests: undefined;
  Capture: undefined;
  Analyzing: undefined;
  Spec: { spec: AiSpec; lowConfidence?: boolean };
  CaptureError: undefined;
};
