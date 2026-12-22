import React from 'react';
import {
  Award,
  BatteryCharging,
  Bike,
  BookOpen,
  Briefcase,
  Building2,
  Camera,
  CandlestickChart,
  Car,
  Cloud,
  CreditCard,
  Dumbbell,
  Gamepad2,
  Globe,
  GraduationCap,
  Headphones,
  HeartHandshake,
  Home,
  Joystick,
  Keyboard,
  Landmark,
  Laptop,
  Layers,
  Lock,
  Luggage,
  Monitor,
  MonitorPlay,
  Network,
  Palette,
  PiggyBank,
  Plane,
  PlaneTakeoff,
  PlaySquare,
  Printer,
  Refrigerator,
  Router,
  SatelliteDish,
  Server,
  Shield,
  ShieldCheck,
  Signal,
  Smartphone,
  SmartphoneNfc,
  Tablet,
  Target,
  TrendingUp,
  Tv,
  Wallet,
  Watch,
  Wifi,
  Zap,
} from 'lucide-react';

export const CategoryIcon: React.FC<{ name: string; className?: string }> = ({ name, className = 'h-5 w-5' }) => {
  switch (name) {
    // Existing 12 category icons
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
    // New 38 category icons
    case 'Award':
      return <Award className={className} />;
    case 'BatteryCharging':
      return <BatteryCharging className={className} />;
    case 'Bike':
      return <Bike className={className} />;
    case 'BookOpen':
      return <BookOpen className={className} />;
    case 'Briefcase':
      return <Briefcase className={className} />;
    case 'Building2':
      return <Building2 className={className} />;
    case 'Camera':
      return <Camera className={className} />;
    case 'CandlestickChart':
      return <CandlestickChart className={className} />;
    case 'Car':
      return <Car className={className} />;
    case 'Cloud':
      return <Cloud className={className} />;
    case 'Dumbbell':
      return <Dumbbell className={className} />;
    case 'Gamepad2':
      return <Gamepad2 className={className} />;
    case 'Globe':
      return <Globe className={className} />;
    case 'GraduationCap':
      return <GraduationCap className={className} />;
    case 'HeartHandshake':
      return <HeartHandshake className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'Joystick':
      return <Joystick className={className} />;
    case 'Keyboard':
      return <Keyboard className={className} />;
    case 'Landmark':
      return <Landmark className={className} />;
    case 'Lock':
      return <Lock className={className} />;
    case 'Luggage':
      return <Luggage className={className} />;
    case 'Monitor':
      return <Monitor className={className} />;
    case 'MonitorPlay':
      return <MonitorPlay className={className} />;
    case 'Network':
      return <Network className={className} />;
    case 'Palette':
      return <Palette className={className} />;
    case 'PiggyBank':
      return <PiggyBank className={className} />;
    case 'Plane':
      return <Plane className={className} />;
    case 'PlaneTakeoff':
      return <PlaneTakeoff className={className} />;
    case 'PlaySquare':
      return <PlaySquare className={className} />;
    case 'Printer':
      return <Printer className={className} />;
    case 'Router':
      return <Router className={className} />;
    case 'Server':
      return <Server className={className} />;
    case 'Shield':
      return <Shield className={className} />;
    case 'SmartphoneNfc':
      return <SmartphoneNfc className={className} />;
    case 'Target':
      return <Target className={className} />;
    case 'TrendingUp':
      return <TrendingUp className={className} />;
    case 'Wallet':
      return <Wallet className={className} />;
    case 'Zap':
      return <Zap className={className} />;
    default:
      return <Layers className={className} />;
  }
};
