import React from 'react';
import {
  Smartphone,
  Signal,
  Tv,
  Laptop,
  ShieldCheck,
  Wifi,
  SatelliteDish,
  Tablet,
  Watch,
  Headphones,
  CreditCard,
  Refrigerator,
  Layers,
} from 'lucide-react';

export const CategoryIcon: React.FC<{ name: string; className?: string }> = ({ name, className = 'h-5 w-5' }) => {
  switch (name) {
    case 'Smartphone':
      return <Smartphone className={className} />;
    case 'Signal':
      return <Signal className={className} />;
    case 'Tv':
      return <Tv className={className} />;
    case 'Laptop':
      return <Laptop className={className} />;
    case 'ShieldCheck':
      return <ShieldCheck className={className} />;
    case 'Wifi':
      return <Wifi className={className} />;
    case 'SatelliteDish':
      return <SatelliteDish className={className} />;
    case 'Tablet':
      return <Tablet className={className} />;
    case 'Watch':
      return <Watch className={className} />;
    case 'Headphones':
      return <Headphones className={className} />;
    case 'CreditCard':
      return <CreditCard className={className} />;
    case 'Refrigerator':
      return <Refrigerator className={className} />;
    default:
      return <Layers className={className} />;
  }
};
