// Plain, server-readable text for the homepage. The live dashboard below is
// loaded by JavaScript, so this gives search engines (and screen readers)
// real content to read and index.

export function HomeIntro() {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-xl sm:text-2xl font-semibold text-zinc-100">
        Live crypto prices, free paper trading &amp; trading duels
      </h1>
      <p className="text-sm text-zinc-400 max-w-3xl">
        NovaX shows real-time prices and charts for 117 cryptocurrencies. Sign up to practice trading with $8,750 of
        pretend money, challenge friends to 1v1 duels, collect badges, and learn crypto with a free quiz. No real money
        is ever involved.
      </p>
    </header>
  );
}

const FAQ = [
  {
    q: "What is NovaX?",
    a: "NovaX is a free crypto dashboard and practice-trading game. You can watch live prices for 117 coins, trade with simulated money, compete on a global leaderboard, and learn the basics of crypto.",
  },
  {
    q: "Is NovaX real money?",
    a: "No. Everything you buy or sell on NovaX uses pretend cash at real live market prices, so you can learn how trading works without risking a cent.",
  },
  {
    q: "How do I start paper trading?",
    a: "Create a free account on the Trade page and you'll get $8,750 of simulated cash. Pick a coin, choose buy or sell, and watch your portfolio and your spot on the leaderboard.",
  },
  {
    q: "Where do the prices come from?",
    a: "Live prices come from Binance's public market data, with Coinbase as a backup. Exchange rates come from the European Central Bank.",
  },
  {
    q: "What are trading duels?",
    a: "A duel is a head-to-head challenge against another player. Both of you start at the same moment, and whoever grows their portfolio by the bigger percentage by the deadline wins.",
  },
];

export function HomeFaq() {
  return (
    <section aria-labelledby="faq-heading" className="flex flex-col gap-3 border-t border-zinc-900 pt-6 mt-2">
      <h2 id="faq-heading" className="text-sm font-semibold text-zinc-100">
        Frequently asked questions
      </h2>
      <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
        {FAQ.map((item) => (
          <div key={item.q}>
            <dt className="text-sm font-medium text-zinc-200">{item.q}</dt>
            <dd className="text-sm text-zinc-500 mt-1">{item.a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
