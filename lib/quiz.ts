export type QuizQuestion = {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
};

export const QUIZ: QuizQuestion[] = [
  {
    question: "What is a blockchain?",
    options: [
      "A bank's private database",
      "A shared public record of transactions kept by many computers",
      "A type of crypto wallet app",
      "A trading strategy",
    ],
    answer: 1,
    explanation: "A blockchain is a ledger copied across thousands of computers, so no single party controls it.",
  },
  {
    question: "Who created Bitcoin?",
    options: ["Elon Musk", "Vitalik Buterin", "Satoshi Nakamoto (a pseudonym)", "Mark Zuckerberg"],
    answer: 2,
    explanation: "Bitcoin was created in 2008-2009 by someone using the name Satoshi Nakamoto. Their real identity is unknown.",
  },
  {
    question: "What is the maximum number of Bitcoin that can ever exist?",
    options: ["1 million", "21 million", "100 million", "There is no limit"],
    answer: 1,
    explanation: "Bitcoin's code caps the supply at 21 million coins, which is part of why people call it digital gold.",
  },
  {
    question: "What does \"HODL\" mean in crypto slang?",
    options: [
      "Hold your coins for the long term instead of selling",
      "Sell everything right away",
      "A type of coin",
      "Hedge On Daily Leverage",
    ],
    answer: 0,
    explanation: "It started as a typo of \"hold\" in a 2013 forum post and became a famous motto.",
  },
  {
    question: "What does FOMO stand for?",
    options: ["Fear Of Missing Out", "Fast Orders Made Online", "Funds On Market Open", "Free Offer, Money Only"],
    answer: 0,
    explanation: "FOMO makes people buy a coin just because it is spiking, often right before it drops.",
  },
  {
    question: "What is a crypto wallet's private key (or seed phrase)?",
    options: [
      "A public username you can share",
      "A secret that proves ownership, which you should never share",
      "A password for the exchange website",
      "A type of coin",
    ],
    answer: 1,
    explanation: "Anyone who has your private key or seed phrase can take your coins. Never share it with anyone.",
  },
  {
    question: "What is diversification?",
    options: [
      "Putting all your money into the best coin",
      "Spreading your money across several assets to reduce risk",
      "Trading as often as possible",
      "Only buying stablecoins",
    ],
    answer: 1,
    explanation: "If one coin crashes, the others can soften the blow, so diversifying lowers your risk.",
  },
  {
    question: "What is a stablecoin (like USDT or USDC) designed to do?",
    options: [
      "Double in price every year",
      "Stay close to the value of $1",
      "Only be used on weekends",
      "Replace the internet",
    ],
    answer: 1,
    explanation: "Stablecoins are pegged to a currency such as the US dollar, so their price barely moves.",
  },
  {
    question: "What is a \"bull market\"?",
    options: [
      "A market where prices are generally rising",
      "A market where prices are generally falling",
      "A market that is closed",
      "A market only for large investors",
    ],
    answer: 0,
    explanation: "Bull markets trend up. A \"bear market\" is the opposite, with prices trending down.",
  },
  {
    question: "How is a coin's market cap calculated?",
    options: [
      "Price multiplied by circulating supply",
      "The highest price it ever reached",
      "The number of people who own it",
      "Trading volume divided by price",
    ],
    answer: 0,
    explanation: "Market cap = price x number of coins in circulation. It shows how big a coin is, not how safe it is.",
  },
  {
    question: "What is a \"rug pull\"?",
    options: [
      "A sudden 5% price dip",
      "When a project's creators abandon it and run off with investors' money",
      "A trading tool",
      "A type of crypto mining",
    ],
    answer: 1,
    explanation: "Rug pulls are scams, which is why you should be careful with brand-new coins that promise huge returns.",
  },
  {
    question: "Which is the best rule for managing risk?",
    options: [
      "Borrow money to buy more",
      "Only invest what you can afford to lose",
      "Put everything into one coin you believe in",
      "Buy whatever is trending on social media",
    ],
    answer: 1,
    explanation: "Crypto prices can swing wildly in a day, so never risk money you need.",
  },
];
