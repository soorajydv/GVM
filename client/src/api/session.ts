import type { SessionState } from '../types';
import { http } from './http';

export interface ConnectInput {
  gitlabUrl: string;
  token: string;
}

export const getSession = () => http<SessionState>('GET', '/session');
export const connect = (input: ConnectInput) => http<SessionState>('POST', '/session', input);
export const disconnect = () => http<void>('DELETE', '/session');
