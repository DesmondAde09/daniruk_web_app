import { apiFetch } from '@/lib/api';
import type { ServicePlan, Transaction } from './types';

export type ServiceId = 'flights' | 'electricity' | 'airtime' | 'data';

export interface Service {
  id: ServiceId;
  name: string;
  tagline: string;
}

export const upcomingFlightsService: Service = {
  id: 'flights',
  name: 'Flights',
  tagline: 'Coming in a new update',
};

export function withUpcomingFlights(services: Service[]): Service[] {
  return [upcomingFlightsService, ...services.filter((service) => service.id !== 'flights')];
}

const taglines: Record<ServiceId, string> = {
  flights: 'Coming in a new update',
  electricity: 'Prepaid & postpaid',
  airtime: 'Top up your phone',
  data: 'Bundles that last',
};

export async function getServices(): Promise<Service[]> {
  const services = await apiFetch<Omit<Service, 'tagline'>[]>('/services');
  return services.map((service) => ({ ...service, tagline: taglines[service.id] }));
}


export function getNetworks(): Promise<ServicePlan[]> {
  return apiFetch<ServicePlan[]>('/services/networks');
}

export function getDataPlans(networkId: string): Promise<ServicePlan[]> {
  return apiFetch<ServicePlan[]>(`/services/networks/${encodeURIComponent(networkId)}/data-plans`);
}

export function getDiscos(): Promise<ServicePlan[]> {
  return apiFetch<ServicePlan[]>('/services/discos');
}

export interface VerifyElectricityMeterInput {
  discoId: string;
  meterNumber: string;
  meterType: 'prepaid' | 'postpaid';
}

export async function verifyElectricityMeter(input: VerifyElectricityMeterInput): Promise<string> {
  const data = await apiFetch<{ customerName: string }>('/services/electricity/verify-meter', {
    method: 'POST',
    body: input,
  });
  return data.customerName;
}

export interface PayBillInput {
  type: 'airtime' | 'data' | 'electricity';
  amountKobo: number;
  meta?: Record<string, string>;
}

export function payBill(input: PayBillInput): Promise<Transaction> {
  return apiFetch<Transaction>('/services/pay', {
    method: 'POST',
    body: { type: input.type, amountKobo: input.amountKobo, meta: input.meta ?? {} },
  });
}
