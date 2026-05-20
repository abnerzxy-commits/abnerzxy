import type { Shift } from './types'

/**
 * Shift storage. Uses Upstash Redis when configured (shared across instances,
 * survives restarts); otherwise falls back to an in-memory map for local/demo.
 *
 * Shifts are stored per week in a Redis hash keyed by `schedule:week:<weekStart>`,
 * field = shift id, value = JSON. This keeps reads cheap (one hash per week).
 */

type RedisClient = import('@upstash/redis').Redis

let _redis: RedisClient | null | undefined
async function getRedis(): Promise<RedisClient | null> {
  if (_redis !== undefined) return _redis
  if (!process.env.UPSTASH_REDIS_REST_URL) {
    _redis = null
    return null
  }
  const { Redis } = await import('@upstash/redis')
  _redis = Redis.fromEnv()
  return _redis
}

const weekKey = (weekStart: string) => `schedule:week:${weekStart}`

// In-memory fallback: weekStart -> (shiftId -> Shift)
const mem = new Map<string, Map<string, Shift>>()

export async function listShifts(weekStart: string): Promise<Shift[]> {
  const redis = await getRedis()
  if (redis) {
    const all = await redis.hgetall<Record<string, Shift>>(weekKey(weekStart))
    return all ? Object.values(all) : []
  }
  return Array.from(mem.get(weekStart)?.values() ?? [])
}

export async function addShift(weekStart: string, shift: Shift): Promise<void> {
  const redis = await getRedis()
  if (redis) {
    await redis.hset(weekKey(weekStart), { [shift.id]: shift })
    return
  }
  const bucket = mem.get(weekStart) ?? new Map<string, Shift>()
  bucket.set(shift.id, shift)
  mem.set(weekStart, bucket)
}

/** Removes a shift only if it belongs to `userId`. Returns true if removed. */
export async function removeShift(
  weekStart: string,
  shiftId: string,
  userId: string,
): Promise<boolean> {
  const redis = await getRedis()
  if (redis) {
    const existing = await redis.hget<Shift>(weekKey(weekStart), shiftId)
    if (!existing || existing.userId !== userId) return false
    await redis.hdel(weekKey(weekStart), shiftId)
    return true
  }
  const bucket = mem.get(weekStart)
  const existing = bucket?.get(shiftId)
  if (!existing || existing.userId !== userId) return false
  bucket!.delete(shiftId)
  return true
}
