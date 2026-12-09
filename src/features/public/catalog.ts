import {
  Gift,
  Landmark,
  Smartphone,
  WalletCards,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export type PublicService = {
  title: string;
  description: string;
  destination: string;
  cta: string;
  icon: LucideIcon;
  tone: string;
};

export const publicServices: PublicService[] = [
  {
    title: 'Gift cards',
    description: 'Submit supported gift cards for review and see the quoted Naira value before you confirm.',
    destination: '/app/trade',
    cta: 'Trade gift cards',
    icon: Gift,
    tone: 'gold',
  },
  {
    title: 'NGN wallet',
    description: 'Keep your Naira balance and transaction history together, with a clear record of every status.',
    destination: '/app',
    cta: 'Open NGN wallet',
    icon: WalletCards,
    tone: 'bronze',
  },
  {
    title: 'Bank transfers',
    description: 'Send Naira to a Nigerian bank account after checking the recipient and transfer summary.',
    destination: '/app/wallet/transfer',
    cta: 'Make a bank transfer',
    icon: Landmark,
    tone: 'sand',
  },
  {
    title: 'Airtime',
    description: 'Top up a Nigerian mobile number on an available network, with a review step before payment.',
    destination: '/app/services/airtime',
    cta: 'Explore airtime',
    icon: Smartphone,
    tone: 'cream',
  },
  {
    title: 'Data',
    description: 'Choose from the plans available in your account and confirm the phone number before paying.',
    destination: '/app/services/data',
    cta: 'Buy data',
    icon: Wifi,
    tone: 'blue',
  },
  {
    title: 'Electricity',
    description: 'Pay an available electricity provider after verifying your meter and reviewing the amount.',
    destination: '/app/services/electricity',
    cta: 'Pay electricity',
    icon: Zap,
    tone: 'yellow',
  },
];

export function signupPath(destination = '/app') {
  return `/signup?next=${encodeURIComponent(destination)}`;
}
