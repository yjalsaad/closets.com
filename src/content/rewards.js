// The rewards rules shown to customers. They mirror the live settings in Bonsai (loyalty_settings, read 2026-12-22): change them there AND here.
export const REWARDS = { welcome: 100, perBd: 1, redeem: 100, tiers: [
  { id: 'Bronze', from: 0, n: ['Bronze', 'برونزي'], perk: ['Points on every order', 'نقاط على كل طلب'] },
  { id: 'Silver', from: 1000, n: ['Silver', 'فضي'], perk: ['Priority scheduling', 'أولوية في المواعيد'] },
  { id: 'Gold', from: 5000, n: ['Gold', 'ذهبي'], perk: ['2% extra points, free delivery', 'نقاط إضافية 2% وتوصيل مجاني'] },
  { id: 'Platinum', from: 15000, n: ['Platinum', 'بلاتيني'], perk: ['3% extra points, free delivery, your own designer', 'نقاط إضافية 3% وتوصيل مجاني ومصمم خاص بك'] },
] };
