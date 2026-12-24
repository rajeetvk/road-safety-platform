import type {
  GeoPoint,
  Hazard,
  Incident,
  IncidentStatus,
  TokenRequest,
  TokenResponse,
  VehicleTelemetry,
} from '@road-safety/contracts';
import { API_URL } from '@/config';
import { setSession } from './session';

export interface Vehicle {
  id: string;
  name: string;
  plateNumber: string;
  videoUrl: string | null;
  liveTelemetry: VehicleTelemetry | null;
}

export interface SentAlert {
  incidentId: string;
  vehicleId: string;
  distanceM: number;
}

export interface FleetSnapshot {
  vehicles: Vehicle[];
  openIncidents: Incident[];
  recentHazards: Hazard[];
  sentAlerts: SentAlert[];
}

async function send<T>(
  path: string,
  { method = 'POST', token, body }: { method?: string; token?: string; body: unknown },
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
  }).catch(() => {
    throw new Error('The server cannot be reached');
  });
  if (response.status === 401 && token) setSession(null);
  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as { message?: unknown } | null;
    throw new Error(
      typeof error?.message === 'string' ? error.message : `Request failed (${response.status})`,
    );
  }
  return (await response.json()) as T;
}

interface GraphqlResult<T> {
  data?: T | null;
  errors?: { message: string; extensions?: { code?: string } }[];
}

async function graphql<T>(token: string, query: string, variables: object = {}): Promise<T> {
  const result = await send<GraphqlResult<T>>('/graphql', { token, body: { query, variables } });
  // GraphQL reports an expired token in the body of a successful response.
  if (result.errors?.some(({ extensions }) => extensions?.code === 'UNAUTHENTICATED')) {
    setSession(null);
  }
  if (!result.data || result.errors) {
    throw new Error(result.errors?.[0]?.message ?? 'The server sent no data');
  }
  return result.data;
}

export const signIn = (credentials: TokenRequest) =>
  send<TokenResponse>('/auth/token', { body: credentials });

export const changeIncidentStatus = (token: string, id: string, status: IncidentStatus) =>
  send<Incident>(`/incidents/${id}/status`, { method: 'PATCH', token, body: { status } });

export const fetchFleetSnapshot = (token: string) =>
  graphql<FleetSnapshot>(
    token,
    `
      query FleetSnapshot {
        vehicles {
          id
          name
          plateNumber
          videoUrl
          liveTelemetry {
            vehicleId
            position {
              lat
              lng
            }
            speedKmh
            headingDeg
            recordedAt
          }
        }
        openIncidents {
          id
          vehicleId
          type
          origin
          status
          position {
            lat
            lng
          }
          impactG
          occurredAt
        }
        recentHazards(limit: 20) {
          id
          vehicleId
          side
          severity
          source
          distanceM
          objectLabel
          detectedAt
        }
        sentAlerts {
          incidentId
          vehicleId
          distanceM
        }
      }
    `,
  );

export async function fetchVehicleTrack(token: string, vehicleId: string): Promise<GeoPoint[]> {
  const { vehicleTrack } = await graphql<{ vehicleTrack: GeoPoint[] }>(
    token,
    `
      query VehicleTrack($vehicleId: ID!) {
        vehicleTrack(vehicleId: $vehicleId, minutes: 10) {
          lat
          lng
        }
      }
    `,
    { vehicleId },
  );
  return vehicleTrack;
}
