import type {
  IncidentReport,
  TelemetryReport,
  TokenRequest,
  TokenResponse,
} from '@road-safety/contracts';
import { API_URL } from '../config';

const TIMEOUT_MS = 10_000;

async function post(path: string, body: unknown, token?: string): Promise<Response> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body),
      signal: abort.signal,
    }).catch(() => {
      throw new Error('The server cannot be reached.');
    });
    if (response.status === 401) {
      throw new Error(token ? 'Please sign in again.' : 'Wrong username or password');
    }
    if (!response.ok) throw new Error(`The server answered ${response.status}.`);
    return response;
  } finally {
    clearTimeout(timer);
  }
}

export async function signIn(credentials: TokenRequest): Promise<TokenResponse> {
  const response = await post('/auth/token', credentials);
  return (await response.json()) as TokenResponse;
}

export async function sendTelemetry(
  token: string,
  vehicleId: string,
  report: TelemetryReport,
): Promise<void> {
  await post(`/vehicles/${vehicleId}/telemetry`, report, token);
}

export async function sendIncident(
  token: string,
  vehicleId: string,
  report: IncidentReport,
): Promise<void> {
  await post(`/vehicles/${vehicleId}/incidents`, report, token);
}
