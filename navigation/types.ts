import type { AiSpec } from '../lib/types';

export type RootStackParamList = {
  AuthEmail: undefined;
  AuthOtp: { email: string };
  MyRequests: undefined;
  Capture: undefined;
  Analyzing: { jobId: string };
  Spec: { jobId: string; spec: AiSpec; lowConfidence?: boolean };
  CaptureError: undefined;
};
