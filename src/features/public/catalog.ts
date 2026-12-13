import type { ServiceIconName } from '@/components/ServiceIcon';
import { features } from '@/config';

export type PublicService = {
  title: string;
  description: string;
  destination: string;
  cta: string;
  icon: ServiceIconName;
  tone: string;
  feature?: 'banking' | 'bills';
};

const services: PublicService[] = [
  {
    title: 'Gift cards',
    description: 'Submit supported gift cards for review and see the quoted Naira value before you confirm.',
    destination: '/app/trade',
    cta: 'Trade gift cards',
    icon: 'gift',
    tone: 'gold',
  },
  {
    title: 'NGN wallet',
    description: 'Keep your Naira balance and transaction history together, with a clear record of every status.',
    destination: '/app',
    cta: 'Open NGN wallet',
    icon: 'wallet',
    tone: 'bronze',
  },
  {
    title: 'Bank transfers',
    description: 'Send Naira to a Nigerian bank account after checking the recipient and transfer summary.',
    destination: '/app/wallet/transfer',
    cta: 'Make a bank transfer',
    feature: 'banking',
    icon: 'bank',
    tone: 'sand',
  },
  {
    title: 'Airtime',
    description: 'Top up a Nigerian mobile number on an available network, with a review step before payment.',
    destination: '/app/services/airtime',
    cta: 'Explore airtime',
    feature: 'bills',
    icon: 'mobile',
    tone: 'cream',
  },
  {
    title: 'Data',
    description: 'Choose from the plans available in your account and confirm the phone number before paying.',
    destination: '/app/services/data',
    cta: 'Buy data',
    feature: 'bills',
    icon: 'wifi',
    tone: 'blue',
  },
  {
    title: 'Electricity',
    description: 'Pay an available electricity provider after verifying your meter and reviewing the amount.',
    destination: '/app/services/electricity',
    cta: 'Pay electricity',
    feature: 'bills',
    icon: 'electricity',
    tone: 'yellow',
  },
];

export function filterPublicServices(
  items: PublicService[],
  enabled: Pick<typeof features, 'banking' | 'bills'>,
): PublicService[] {
  return items.filter((service) => !service.feature || enabled[service.feature]);
}

export const publicServices = filterPublicServices(services, features);

export function signupPath(destination = '/app') {
  return `/signup?next=${encodeURIComponent(destination)}`;
}
