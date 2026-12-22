import type { EditorialArticle } from '../types';

export const EDITORIAL_ARTICLES: EditorialArticle[] = [
  {
    id: 'guide-smartphones-framework',
    slug: 'how-to-compare-smartphones-in-india',
    kind: 'buying-guide',
    title: 'How to Compare Smartphones Beyond Megapixels and Benchmark Numbers',
    summary:
      'A practical side-by-side checklist covering display calibration, sustained battery capacity, charging standards, software support windows, and 5G band coverage.',
    categorySlug: 'smartphones',
    relatedCategories: ['tablets', 'smartwatches', 'audio'],
    readMinutes: 5,
    authorLabel: 'MyPlatform Buying Framework',
    statusLabel: 'Editorial Template · Evergreen Guide',
    isTemplate: true,
    keyTakeaways: [
      'Compare sensor size, OIS, and ultrawide consistency instead of headline megapixel counts alone.',
      'Check OS update years and security patch cadence alongside chipset efficiency.',
      'Confirm charger-in-box inclusion and repair part availability in India before comparing sticker price.',
    ],
    sections: [
      {
        heading: '1. Display, brightness, and everyday legibility',
        body: 'Two AMOLED screens with the same refresh rate can perform very differently outdoors. When comparing models side by side, check panel technology, LTPO adaptive refresh support, resolution density, and protective glass ratings.',
        checklist: [
          'Panel type (LTPO OLED vs standard AMOLED vs IPS LCD)',
          'Peak and sustained outdoor brightness figures',
          'Refresh rate stepping (e.g., 1–120Hz vs fixed 60/120Hz)',
        ],
      },
      {
        heading: '2. Performance longevity and memory',
        body: 'Rather than relying on synthetic launch-day scores, prioritize adequate RAM headroom, modern storage speeds, and confirmed OS upgrade policies. Balanced thermal efficiency keeps everyday responsiveness consistent.',
      },
      {
        heading: '3. Battery capacity and charging trade-offs',
        body: 'Compare battery capacity in mAh alongside fast-charging wattage and wireless charging support. Remember to verify whether a compatible adapter ships in the retail box when evaluating total cost of ownership.',
      },
    ],
  },
  {
    id: 'guide-electric-cars-india',
    slug: 'ev-vs-petrol-comparison-checklist',
    kind: 'buying-guide',
    title: 'Electric Cars vs Petrol SUVs: What to Compare Before Shortlisting',
    summary:
      'Break down battery capacity, certified versus real-world range expectations, AC/DC charging speeds, warranty duration, and annual running assumptions.',
    categorySlug: 'electric-cars',
    relatedCategories: ['cars', 'electric-scooters', 'car-insurance'],
    readMinutes: 6,
    authorLabel: 'MyPlatform Buying Framework',
    statusLabel: 'Editorial Template · Evergreen Guide',
    isTemplate: true,
    keyTakeaways: [
      'Always evaluate battery pack kWh and DC fast-charge time (10–80%) next to claimed driving range.',
      'Compare dedicated high-voltage battery warranty years and kilometre limits separately from vehicle warranty.',
      'Factor home charger installation cost and highway charger density along your usual routes.',
    ],
    sections: [
      {
        heading: '1. Range realism and battery chemistry',
        body: 'Certified test-cycle ranges are useful for apples-to-apples comparisons within the same test standard, though highway speeds and AC usage reduce actual range. Larger battery packs also tend to reduce daily charging frequency.',
        checklist: [
          'Usable battery capacity (kWh)',
          'Claimed range test cycle label (MIDC / WLTP)',
          'Peak DC fast-charging input (kW) and AC wall-box speed',
        ],
      },
      {
        heading: '2. Safety equipment and ownership coverage',
        body: 'Compare standard safety kit—airbag count, ESC, ADAS suite, and independent crash-test ratings where published—plus battery warranty terms before looking at variant pricing.',
      },
    ],
  },
  {
    id: 'guide-health-insurance-terms',
    slug: 'health-insurance-waiting-periods-explained',
    kind: 'explainer',
    title: 'Understanding Waiting Periods, Room Rent Caps, and Co-Pay in Health Insurance',
    summary:
      'Learn how policy fine print affects real hospital claims so you can read sum insured figures and annual premiums in the right context.',
    categorySlug: 'health-insurance',
    relatedCategories: ['term-life-insurance', 'car-insurance', 'travel-insurance'],
    readMinutes: 6,
    authorLabel: 'MyPlatform Buying Framework',
    statusLabel: 'Editorial Template · Informational Only',
    isTemplate: true,
    keyTakeaways: [
      'Lower premiums can conceal room-rent sub-limits or percentage co-payment clauses.',
      'Verify pre-existing disease (PED) and specific-illness waiting periods before switching insurers.',
      'Always confirm inclusions, exclusions, and claim rules inside the official policy brochure (IRDAI-regulated documents).',
    ],
    sections: [
      {
        heading: '1. Why room-rent caps matter during claims',
        body: 'If a policy limits daily room rent to a fixed amount or percentage of sum insured, proportionate deductions can apply across doctor visits, diagnostics, and procedure charges—not just the bed cost.',
      },
      {
        heading: '2. Restoration, bonuses, and network hospitals',
        body: 'When comparing plans side by side, check whether restoration triggers for the same or unrelated illnesses, how no-claim bonuses accumulate, and whether preferred hospitals near your residence offer cashless admission.',
        checklist: [
          'Pre-existing disease waiting period (months / years)',
          'Room rent limit (No cap vs fixed / % cap)',
          'Co-payment clauses by age or city zone',
        ],
      },
    ],
  },
  {
    id: 'guide-laptops-use-case',
    slug: 'choosing-laptops-by-workload',
    kind: 'buying-guide',
    title: 'Choosing a Laptop by Workload: Office, Coding, Study, or Video Editing',
    summary:
      'Match processor tier, RAM upgradeability, GPU class, display colour coverage, and chassis weight to what you actually run every day.',
    categorySlug: 'laptops',
    relatedCategories: ['computer-monitors', 'tablets', 'computer-accessories'],
    readMinutes: 5,
    authorLabel: 'MyPlatform Buying Framework',
    statusLabel: 'Editorial Template · Evergreen Guide',
    isTemplate: true,
    keyTakeaways: [
      'Prioritize 16 GB RAM and SSD storage for smooth multitasking across modern browser and productivity apps.',
      'For creators and photographers, sRGB/DCI-P3 colour gamut matters more than high refresh rate alone.',
      'Check port selection (USB-C PD, HDMI, SD reader) and charger portability before buying thin ultrabooks.',
    ],
    sections: [
      {
        heading: '1. Mobility vs sustained thermal power',
        body: 'Thin-and-light ultrabooks excel at battery endurance and travel comfort, while thicker creator and gaming laptops handle prolonged rendering or compilation with higher sustained wattages.',
      },
      {
        heading: '2. Upgradeability and repair considerations',
        body: 'Before comparing price tags, check whether RAM and NVMe storage slots are soldered or user-accessible, as upgrading early can extend a laptop’s useful lifespan by several years.',
      },
    ],
  },
  {
    id: 'guide-credit-cards-fees',
    slug: 'credit-card-fee-waivers-and-reward-math',
    kind: 'explainer',
    title: 'How to Evaluate Credit Card Joining Fees, Waiver Thresholds, and Reward Exclusions',
    summary:
      'A transparent framework for comparing annual fees, lounge access spend criteria, forex markup percentages, and category caps using official MITC sheets.',
    categorySlug: 'credit-cards',
    relatedCategories: ['bank-accounts', 'digital-payment-apps', 'personal-loans'],
    readMinutes: 4,
    authorLabel: 'MyPlatform Buying Framework',
    statusLabel: 'Editorial Template · Informational Only',
    isTemplate: true,
    keyTakeaways: [
      'Always read the bank’s official Most Important Terms & Conditions (MITC) before applying.',
      'Subtract excluded categories (rent, wallet loads, utilities, fuel) when calculating fee-waiver feasibility.',
      'Compare reward redemption fees and minimum point values rather than headline points per ₹100.',
    ],
    sections: [
      {
        heading: '1. Real annual cost vs headline rewards',
        body: 'Annual fees plus GST make sense only if the benefits you genuinely use—cashback caps, milestone vouchers, or travel waivers—comfortably outweigh the recurring cost without encouraging unnecessary spending.',
      },
      {
        heading: '2. Forex markup and international trips',
        body: 'If you transact in foreign currencies, compare forex markup percentages (plus GST) alongside reward rates on international spend to avoid surprise charges on statements.',
      },
    ],
  },
  {
    id: 'guide-broadband-fup',
    slug: 'broadband-speed-fup-and-latency-guide',
    kind: 'buying-guide',
    title: 'Fiber Broadband Plans Explained: Speed Tiers, FUP Limits, and Billing Cycles',
    summary:
      'Compare symmetrical upload speeds, installation charges, bundled OTT add-ons, router deposits, and long-term recharge lock-ins across fiber providers.',
    categorySlug: 'broadband',
    relatedCategories: ['wifi-routers', 'ott-subscriptions', 'mobile-recharge'],
    readMinutes: 4,
    authorLabel: 'MyPlatform Buying Framework',
    statusLabel: 'Editorial Template · Evergreen Guide',
    isTemplate: true,
    keyTakeaways: [
      'Symmetrical upload and download speeds matter for video calls, cloud backups, and remote work.',
      'Separate pure internet tariffs from bundled OTT subscriptions when checking true monthly cost.',
      'Verify GST inclusion, security deposits, and advance billing requirements before locking into 6- or 12-month plans.',
    ],
    sections: [
      {
        heading: '1. How much bandwidth does a household need?',
        body: 'Stable fiber latency and modern dual-band Wi-Fi placement often fix buffering more effectively than paying for ultra-high peak Mbps plans.',
      },
      {
        heading: '2. Router hardware and coverage',
        body: 'For larger homes or thick concrete walls, pairing a solid mid-tier broadband plan with a dedicated Wi-Fi 6 router or mesh kit generally delivers stronger room-to-room speeds.',
      },
    ],
  },
];

export const EDITORIAL_EMPTY_NOTICES = {
  news: {
    title: 'No verified news dispatches connected yet',
    description:
      'MyPlatform never publishes fabricated tech announcements, invented launch dates, or copied articles. Connect an authorized editorial CMS or publish verified dispatches through your backend to populate this feed.',
  },
  review: {
    title: 'No verified hands-on product reviews published yet',
    description:
      'We do not fabricate reviewer names, star ratings, or fake lab benchmarks. Verified, attributed hands-on reviews can be drafted in the Admin Console and connected to a live editorial backend later.',
  },
};
