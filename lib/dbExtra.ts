import { getPool, type Holding } from "@/lib/db";

// Tables and queries for achievements, equity-curve snapshots, and duels.
// Kept apart from ensureSchema() so a problem here can never affect sign-in,
// trading, or the dashboard. Only the newer feature routes call it.

let extraSchemaReady: Promise<void> | null = null;

export function ensureExtraSchema(): Promise<void> {
  if (!extraSchemaReady) {
    extraSchemaReady = getPool()
      .query(
        `
        CREATE TABLE IF NOT EXISTS achievements (
          user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          key TEXT NOT NULL,
          unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          PRIMARY KEY (user_id, key)
        );
        CREATE TABLE IF NOT EXISTS portfolio_snapshots (
          id SERIAL PRIMARY KEY,
          user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          value NUMERIC NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS portfolio_snapshots_user_idx ON portfolio_snapshots(user_id, created_at);
        CREATE TABLE IF NOT EXISTS duels (
          id SERIAL PRIMARY KEY,
          challenger_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          opponent_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          duration_hours INT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          started_at TIMESTAMPTZ,
          ends_at TIMESTAMPTZ,
          challenger_start NUMERIC,
          opponent_start NUMERIC,
          challenger_end NUMERIC,
          opponent_end NUMERIC,
          winner_id INT
        );
      `
      )
      .then(() => undefined)
      .catch((err) => {
        extraSchemaReady = null;
        throw err;
      });
  }
  return extraSchemaReady;
}

export async function getCashAndHoldings(
  userIds: number[]
): Promise<Map<number, { cash: number; holdings: Holding[] }>> {
  const result = new Map<number, { cash: number; holdings: Holding[] }>();
  if (userIds.length === 0) return result;

  const [users, holdings] = await Promise.all([
    getPool().query<{ id: number; cash_balance: string }>(
      `SELECT id, cash_balance FROM users WHERE id = ANY($1::int[])`,
      [userIds]
    ),
    getPool().query<{ user_id: number; symbol: string; quantity: string }>(
      `SELECT user_id, symbol, quantity FROM holdings WHERE user_id = ANY($1::int[]) AND quantity > 0`,
      [userIds]
    ),
  ]);

  for (const u of users.rows) result.set(u.id, { cash: Number(u.cash_balance), holdings: [] });
  for (const h of holdings.rows) {
    result.get(h.user_id)?.holdings.push({ symbol: h.symbol, quantity: Number(h.quantity) });
  }
  return result;
}

// --- Achievements ---

export async function getAchievements(userId: number): Promise<{ key: string; unlockedAt: Date }[]> {
  const result = await getPool().query<{ key: string; unlocked_at: Date }>(
    `SELECT key, unlocked_at FROM achievements WHERE user_id = $1 ORDER BY unlocked_at`,
    [userId]
  );
  return result.rows.map((r) => ({ key: r.key, unlockedAt: r.unlocked_at }));
}

// Returns only the keys that were newly unlocked by this call.
export async function unlockAchievements(userId: number, keys: string[]): Promise<string[]> {
  if (keys.length === 0) return [];
  const result = await getPool().query<{ key: string }>(
    `INSERT INTO achievements (user_id, key)
     SELECT $1::int, k FROM unnest($2::text[]) AS k
     ON CONFLICT (user_id, key) DO NOTHING
     RETURNING key`,
    [userId, keys]
  );
  return result.rows.map((r) => r.key);
}

export async function getTradeStats(userId: number): Promise<{ tradeCount: number; symbols: string[] }> {
  const [count, symbols] = await Promise.all([
    getPool().query<{ count: string }>(`SELECT count(*) FROM trades WHERE user_id = $1`, [userId]),
    getPool().query<{ symbol: string }>(`SELECT DISTINCT symbol FROM trades WHERE user_id = $1`, [userId]),
  ]);
  return { tradeCount: Number(count.rows[0].count), symbols: symbols.rows.map((r) => r.symbol) };
}

// --- Portfolio equity curve ---

// Stores at most one snapshot per user per 10 minutes.
export async function recordSnapshot(userId: number, value: number): Promise<void> {
  const inserted = await getPool().query(
    `INSERT INTO portfolio_snapshots (user_id, value)
     SELECT $1::int, $2::numeric
     WHERE NOT EXISTS (
       SELECT 1 FROM portfolio_snapshots
       WHERE user_id = $1::int AND created_at > now() - interval '10 minutes'
     )`,
    [userId, value]
  );
  if ((inserted.rowCount ?? 0) > 0) {
    await getPool().query(
      `DELETE FROM portfolio_snapshots WHERE user_id = $1 AND created_at < now() - interval '30 days'`,
      [userId]
    );
  }
}

export async function getSnapshots(userId: number): Promise<{ t: number; v: number }[]> {
  const result = await getPool().query<{ created_at: Date; value: string }>(
    `SELECT created_at, value FROM (
       SELECT created_at, value FROM portfolio_snapshots
       WHERE user_id = $1 AND created_at > now() - interval '7 days'
       ORDER BY created_at DESC LIMIT 300
     ) recent ORDER BY created_at ASC`,
    [userId]
  );
  return result.rows.map((r) => ({ t: new Date(r.created_at).getTime(), v: Number(r.value) }));
}

// --- Duels ---

export type DuelStatus = "pending" | "active" | "finished" | "declined" | "cancelled";

export type DuelRow = {
  id: number;
  challenger_id: number;
  opponent_id: number;
  challenger_name: string | null;
  opponent_name: string | null;
  duration_hours: number;
  status: DuelStatus;
  created_at: Date;
  started_at: Date | null;
  ends_at: Date | null;
  challenger_start: string | null;
  opponent_start: string | null;
  challenger_end: string | null;
  opponent_end: string | null;
  winner_id: number | null;
};

const DUEL_SELECT = `
  SELECT d.id, d.challenger_id, d.opponent_id, d.duration_hours, d.status, d.created_at,
         d.started_at, d.ends_at, d.challenger_start, d.opponent_start,
         d.challenger_end, d.opponent_end, d.winner_id,
         cu.display_name AS challenger_name, ou.display_name AS opponent_name
  FROM duels d
  JOIN users cu ON cu.id = d.challenger_id
  JOIN users ou ON ou.id = d.opponent_id`;

export async function findUsersByDisplayName(name: string): Promise<{ id: number }[]> {
  const result = await getPool().query<{ id: number }>(
    `SELECT id FROM users WHERE lower(display_name) = lower($1)`,
    [name]
  );
  return result.rows;
}

export async function countOpenDuels(userId: number): Promise<number> {
  const result = await getPool().query<{ count: string }>(
    `SELECT count(*) FROM duels
     WHERE status IN ('pending', 'active') AND (challenger_id = $1 OR opponent_id = $1)`,
    [userId]
  );
  return Number(result.rows[0].count);
}

export async function openDuelExistsBetween(a: number, b: number): Promise<boolean> {
  const result = await getPool().query(
    `SELECT 1 FROM duels
     WHERE status IN ('pending', 'active')
       AND ((challenger_id = $1 AND opponent_id = $2) OR (challenger_id = $2 AND opponent_id = $1))
     LIMIT 1`,
    [a, b]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function createDuel(challengerId: number, opponentId: number, durationHours: number): Promise<number> {
  const result = await getPool().query<{ id: number }>(
    `INSERT INTO duels (challenger_id, opponent_id, duration_hours) VALUES ($1, $2, $3) RETURNING id`,
    [challengerId, opponentId, durationHours]
  );
  return result.rows[0].id;
}

export async function getDuelsForUser(userId: number): Promise<DuelRow[]> {
  const result = await getPool().query<DuelRow>(
    `${DUEL_SELECT}
     WHERE d.challenger_id = $1 OR d.opponent_id = $1
     ORDER BY d.created_at DESC LIMIT 50`,
    [userId]
  );
  return result.rows;
}

export async function getDuelById(id: number): Promise<DuelRow | null> {
  const result = await getPool().query<DuelRow>(`${DUEL_SELECT} WHERE d.id = $1`, [id]);
  return result.rows[0] ?? null;
}

// Each of these only applies if the duel is still in the expected state, so
// double-clicks and races can't apply a change twice.
export async function activateDuel(id: number, challengerStart: number, opponentStart: number): Promise<boolean> {
  const result = await getPool().query(
    `UPDATE duels
     SET status = 'active', started_at = now(),
         ends_at = now() + make_interval(hours => duration_hours),
         challenger_start = $2, opponent_start = $3
     WHERE id = $1 AND status = 'pending'`,
    [id, challengerStart, opponentStart]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function closePendingDuel(id: number, newStatus: "declined" | "cancelled"): Promise<boolean> {
  const result = await getPool().query(`UPDATE duels SET status = $2 WHERE id = $1 AND status = 'pending'`, [
    id,
    newStatus,
  ]);
  return (result.rowCount ?? 0) > 0;
}

export async function finishDuel(
  id: number,
  challengerEnd: number,
  opponentEnd: number,
  winnerId: number | null
): Promise<boolean> {
  const result = await getPool().query(
    `UPDATE duels
     SET status = 'finished', challenger_end = $2, opponent_end = $3, winner_id = $4
     WHERE id = $1 AND status = 'active'`,
    [id, challengerEnd, opponentEnd, winnerId]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function getDuelWins(userId: number): Promise<number> {
  const result = await getPool().query<{ count: string }>(
    `SELECT count(*) FROM duels WHERE status = 'finished' AND winner_id = $1`,
    [userId]
  );
  return Number(result.rows[0].count);
}

export async function getActiveDuelCount(): Promise<number> {
  const result = await getPool().query<{ count: string }>(`SELECT count(*) FROM duels WHERE status = 'active'`);
  return Number(result.rows[0].count);
}
