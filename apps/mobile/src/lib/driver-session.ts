/** A signed-in driver. Unlike an operator, a driver always has a vehicle. */
export interface DriverSession {
  token: string;
  username: string;
  vehicleId: string;
}
