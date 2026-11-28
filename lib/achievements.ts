export type Achievement = {
  key: string;
  name: string;
  emoji: string;
  description: string;
};

export const ACHIEVEMENTS: Achievement[] = [
  { key: "first_trade", name: "First Trade", emoji: "🎯", description: "Make your first buy or sell." },
  { key: "ten_trades", name: "Getting Serious", emoji: "🔟", description: "Make 10 trades." },
  { key: "fifty_trades", name: "Trading Machine", emoji: "🚀", description: "Make 50 trades." },
  { key: "diversified", name: "Diversified", emoji: "🧺", description: "Hold 5 or more different coins at once." },
  { key: "explorer", name: "Explorer", emoji: "🧭", description: "Trade a coin from the More Coins list." },
  { key: "in_the_green", name: "In The Green", emoji: "📈", description: "Be up 5% or more overall." },
  { key: "double_digits", name: "Double Digits", emoji: "💎", description: "Be up 10% or more overall." },
  { key: "big_money", name: "Big Money", emoji: "💰", description: "Reach a total portfolio value of $10,000." },
  { key: "scholar", name: "Scholar", emoji: "🎓", description: "Score 70% or better on the Crypto Academy quiz." },
  { key: "quiz_master", name: "Quiz Master", emoji: "🧠", description: "Get a perfect score on the Crypto Academy quiz." },
  { key: "duelist", name: "Duelist", emoji: "⚔️", description: "Finish a trading duel." },
  { key: "duel_winner", name: "Duel Winner", emoji: "🏆", description: "Win a trading duel." },
];

export const XP_PER_ACHIEVEMENT = 100;
export const XP_PER_TRADE = 5;
export const XP_PER_DUEL_WIN = 150;
export const XP_PER_LEVEL = 300;

export function levelInfo(xp: number): { level: number; xpIntoLevel: number; xpForNext: number } {
  return {
    level: Math.floor(xp / XP_PER_LEVEL) + 1,
    xpIntoLevel: xp % XP_PER_LEVEL,
    xpForNext: XP_PER_LEVEL,
  };
}
