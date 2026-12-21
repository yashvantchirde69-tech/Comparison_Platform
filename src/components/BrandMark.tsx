import React from 'react';

interface BrandStyle {
  initials: string;
  bg: string;
  text: string;
  ring?: string;
}

const BRAND_MAP: Record<string, BrandStyle> = {
  // Telecom Operators
  jio: { initials: 'Jio', bg: '#0A2885', text: '#FFFFFF' },
  jiofiber: { initials: 'JF', bg: '#0A2885', text: '#FFFFFF' },
  airtel: { initials: 'A', bg: '#E40000', text: '#FFFFFF' },
  'airtel xstream fiber': { initials: 'AX', bg: '#E40000', text: '#FFFFFF' },
  'airtel digital tv': { initials: 'AD', bg: '#E40000', text: '#FFFFFF' },
  vi: { initials: 'Vi', bg: '#ED1C24', text: '#FFD400' },
  bsnl: { initials: 'BS', bg: '#0056A6', text: '#FFFFFF' },
  'act fibernet': { initials: 'ACT', bg: '#D91B24', text: '#FFFFFF' },
  'tata play': { initials: 'TP', bg: '#6E2A8B', text: '#FFFFFF' },
  // Smartphone & Tech Brands
  apple: { initials: 'AP', bg: '#111827', text: '#FFFFFF' },
  samsung: { initials: 'S', bg: '#1428A0', text: '#FFFFFF' },
  oneplus: { initials: '1+', bg: '#EB0028', text: '#FFFFFF' },
  'google pixel': { initials: 'G', bg: '#1A73E8', text: '#FFFFFF' },
  xiaomi: { initials: 'Mi', bg: '#FF6900', text: '#FFFFFF' },
  lenovo: { initials: 'L', bg: '#E2231A', text: '#FFFFFF' },
  asus: { initials: 'AS', bg: '#00539B', text: '#FFFFFF' },
  dell: { initials: 'D', bg: '#007DB8', text: '#FFFFFF' },
  hp: { initials: 'HP', bg: '#0096D6', text: '#FFFFFF' },
  sony: { initials: 'SY', bg: '#0F172A', text: '#FFFFFF' },
  amazfit: { initials: 'AZ', bg: '#0D9488', text: '#FFFFFF' },
  boat: { initials: 'bA', bg: '#111827', text: '#F43F5E' },
  jbl: { initials: 'JBL', bg: '#FF3300', text: '#FFFFFF' },
  lg: { initials: 'LG', bg: '#A50034', text: '#FFFFFF' },
  bosch: { initials: 'B', bg: '#E20015', text: '#FFFFFF' },
  // OTT Services
  netflix: { initials: 'N', bg: '#141414', text: '#E50914' },
  'amazon prime video': { initials: 'PV', bg: '#00A8E1', text: '#FFFFFF' },
  jiohotstar: { initials: 'JH', bg: '#1D4ED8', text: '#FFFFFF' },
  sonyliv: { initials: 'SL', bg: '#1E293B', text: '#FACC15' },
  zee5: { initials: 'Z5', bg: '#6D28D9', text: '#FFFFFF' },
  // Banks & Insurers
  'hdfc bank': { initials: 'HB', bg: '#004C8F', text: '#FFFFFF' },
  'sbi card': { initials: 'SBI', bg: '#1B5E9E', text: '#FFFFFF' },
  'icici bank': { initials: 'IC', bg: '#B02A30', text: '#FFFFFF' },
  'star health': { initials: 'SH', bg: '#0E4C92', text: '#FFFFFF' },
  'hdfc ergo': { initials: 'HE', bg: '#DC2626', text: '#FFFFFF' },
};

export function getBrandStyle(name: string): BrandStyle {
  const key = name.trim().toLowerCase();
  if (BRAND_MAP[key]) return BRAND_MAP[key];
  const words = name.trim().split(/\s+/);
  const initials = words.length >= 2
    ? (words[0][0] + words[1][0]).toUpperCase()
    : name.trim().slice(0, 2).toUpperCase() || 'MP';
  return {
    initials,
    bg: '#172554',
    text: '#FFFFFF',
  };
}

export const BrandMark: React.FC<{
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}> = ({ name, size = 'sm', showLabel = false, className = '' }) => {
  const style = getBrandStyle(name);
  const dims =
    size === 'xs'
      ? 'h-6 min-w-6 px-1 text-[10px] rounded-md'
      : size === 'sm'
      ? 'h-8 min-w-8 px-1.5 text-[11px] rounded-lg'
      : size === 'md'
      ? 'h-10 min-w-10 px-2 text-xs rounded-lg'
      : 'h-12 min-w-12 px-2.5 text-sm rounded-xl';

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span
        aria-hidden="true"
        style={{ backgroundColor: style.bg, color: style.text }}
        className={`inline-flex items-center justify-center font-display font-bold tracking-tight shrink-0 shadow-xs border border-black/5 dark:border-white/10 ${dims}`}
      >
        {style.initials}
      </span>
      {showLabel && (
        <span className="font-medium text-[#0F172A] dark:text-slate-100 truncate">
          {name}
        </span>
      )}
    </span>
  );
};

export const POPULAR_BRANDS = [
  { name: 'Apple', category: 'smartphones' as const, group: 'Devices' },
  { name: 'Samsung', category: 'smartphones' as const, group: 'Devices' },
  { name: 'OnePlus', category: 'smartphones' as const, group: 'Devices' },
  { name: 'Google Pixel', category: 'smartphones' as const, group: 'Devices' },
  { name: 'Jio', category: 'mobile-recharge' as const, group: 'Telecom' },
  { name: 'Airtel', category: 'mobile-recharge' as const, group: 'Telecom' },
  { name: 'Vi', category: 'mobile-recharge' as const, group: 'Telecom' },
  { name: 'BSNL', category: 'mobile-recharge' as const, group: 'Telecom' },
  { name: 'Netflix', category: 'ott-subscriptions' as const, group: 'OTT' },
  { name: 'Amazon Prime Video', category: 'ott-subscriptions' as const, group: 'OTT' },
  { name: 'JioHotstar', category: 'ott-subscriptions' as const, group: 'OTT' },
  { name: 'Sony', category: 'audio' as const, group: 'Audio' },
  { name: 'Lenovo', category: 'laptops' as const, group: 'Laptops' },
  { name: 'Asus', category: 'laptops' as const, group: 'Laptops' },
  { name: 'HDFC Bank', category: 'credit-cards' as const, group: 'Banking' },
  { name: 'SBI Card', category: 'credit-cards' as const, group: 'Banking' },
];
