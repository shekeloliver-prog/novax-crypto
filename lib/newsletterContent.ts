// Rotating educational content for the digest. Each piece is picked by the
// day of the year, so every issue shows something different and the same
// issue always shows the same thing.

import { QUIZ, type QuizQuestion } from "./quiz";

export type GlossaryTerm = { term: string; meaning: string };

export const GLOSSARY: GlossaryTerm[] = [
  { term: "Blockchain", meaning: "A shared public record of transactions that thousands of computers keep in sync, so no single company controls it." },
  { term: "Wallet", meaning: "An app or device that holds the secret keys proving your coins are yours. It does not store coins like a purse." },
  { term: "Private key", meaning: "The secret code that lets you move your coins. Anyone who has it controls your funds, so never share it." },
  { term: "Seed phrase", meaning: "A list of 12 or 24 words that can restore your wallet. Treat it like the master key to everything." },
  { term: "Market cap", meaning: "A coin's price multiplied by how many coins exist. It shows how big a coin is, not how safe it is." },
  { term: "Volume", meaning: "How much of a coin was traded in a period. High volume usually means it is easier to buy and sell." },
  { term: "Bull market", meaning: "A period when prices are broadly rising and optimism is high." },
  { term: "Bear market", meaning: "A period when prices are broadly falling, often by 20% or more, and sentiment is gloomy." },
  { term: "HODL", meaning: "Holding a coin for the long term instead of selling. It began as a typo of \"hold\" in a 2013 forum post." },
  { term: "FOMO", meaning: "Fear Of Missing Out: the urge to buy something just because it is spiking. It often ends in buying the top." },
  { term: "FUD", meaning: "Fear, Uncertainty and Doubt: negative news or rumors, sometimes spread on purpose to scare people into selling." },
  { term: "Altcoin", meaning: "Any cryptocurrency that is not Bitcoin, such as Ethereum, Solana or Dogecoin." },
  { term: "Stablecoin", meaning: "A coin designed to stay near $1 (like USDT or USDC), so its price barely moves." },
  { term: "Liquidity", meaning: "How quickly you can buy or sell without moving the price much. Thin liquidity means jumpy prices." },
  { term: "Volatility", meaning: "How wildly a price swings. Crypto is far more volatile than most stocks or currencies." },
  { term: "Diversification", meaning: "Spreading money across several assets so one bad pick can't sink your whole portfolio." },
  { term: "Market order", meaning: "An order to buy or sell immediately at the best price currently available." },
  { term: "Limit order", meaning: "An order that only executes at a price you choose or better, so you control the price but not the timing." },
  { term: "Gas fee", meaning: "The small fee paid to the network to process a transaction, especially on Ethereum." },
  { term: "Halving", meaning: "A Bitcoin event about every four years that cuts the reward for mining new blocks in half, slowing new supply." },
  { term: "Mining", meaning: "Using computers to verify transactions and secure a blockchain like Bitcoin, in return for newly created coins." },
  { term: "Staking", meaning: "Locking up coins to help run a proof-of-stake network, usually in return for rewards." },
  { term: "DeFi", meaning: "Decentralized Finance: lending, trading and earning interest through code on a blockchain instead of a bank." },
  { term: "NFT", meaning: "A unique digital item (like art or a collectible) whose ownership is recorded on a blockchain." },
  { term: "Whale", meaning: "Someone who holds a huge amount of a coin. Their trades can move the price." },
  { term: "Rug pull", meaning: "A scam where a project's creators drain the money and disappear. Be careful with brand-new coins promising huge returns." },
  { term: "All-time high (ATH)", meaning: "The highest price a coin has ever reached." },
  { term: "Dip", meaning: "A short-term drop in price. Some people try to \"buy the dip\", but nobody knows where the bottom is." },
  { term: "Pump and dump", meaning: "A scheme where a coin is hyped to push the price up, then the organizers sell to everyone who piled in." },
  { term: "Paper trading", meaning: "Practicing with pretend money at real prices, which is exactly what NovaX lets you do." },
];

export const TIPS: string[] = [
  "Never invest more than you can afford to lose. Crypto can swing 10% in a single day.",
  "If a coin has already jumped 50% today, the easy gains are usually gone. Chasing pumps is how people buy the top.",
  "Write down why you are buying before you buy. If you can't explain it in a sentence, wait.",
  "Spreading money across several coins is usually safer than putting everything into one.",
  "Don't check prices every five minutes. Constant watching leads to panic decisions.",
  "Anyone promising guaranteed returns is lying. Real investing always has risk.",
  "Never share your seed phrase or private key with anyone. No real support team will ever ask for it.",
  "Decide your exit before you enter: how much loss are you OK with, and when would you take profit?",
  "Practice first. Paper trading shows you how you react to losses without risking a cent.",
  "Be suspicious of coins you only hear about from random social media accounts.",
  "Bitcoin and Ethereum tend to move first. Smaller coins often swing harder in both directions.",
  "Check the Fear & Greed Index: extreme greed is often a warning sign, extreme fear sometimes an opportunity.",
  "Keep a trade journal. Reviewing your wins and losses is the fastest way to improve.",
  "Double-check every link and website address. Fake sites that copy real exchanges are common.",
  "Taking small profits is not a mistake. Nobody ever went broke locking in a gain.",
];

function dayOfYear(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  return Math.floor((date.getTime() - start) / 86_400_000);
}

export function pickWord(date: Date): GlossaryTerm {
  return GLOSSARY[dayOfYear(date) % GLOSSARY.length];
}

export function pickTip(date: Date): string {
  return TIPS[(dayOfYear(date) * 3 + 1) % TIPS.length];
}

export function pickQuiz(date: Date): QuizQuestion {
  return QUIZ[(dayOfYear(date) * 5 + 2) % QUIZ.length];
}
