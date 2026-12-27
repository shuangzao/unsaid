// Instagram discovery via Meta Graph API (Unified Login, graph.facebook.com).
//
// Hashtag Search API: GET /ig_hashtag_search?user_id=<IG_ID>&q=<exact name>
//   - Exact hashtag name only; there is no prefix/autocomplete endpoint.
//   - Requires App Review approval for the "Instagram Public Content Access"
//     feature + instagram_basic permission, and business verification.
//   - Limit: 30 unique hashtags per IG account per rolling 7 days; media
//     calls count too. Therefore this is gated behind
//     INSTAGRAM_HASHTAG_SEARCH_ENABLED=true and must only be enabled after
//     App Review approval, otherwise calls fail and quota may be consumed.
//
// Mentions & Tags API only covers mentions/tags OF our own account
// (webhook + mentioned_media/mentioned_comment + /tags edge); it cannot
// search or validate arbitrary usernames. Exact-username validation of a
// Business/Creator account is Business Discovery:
//   GET /<IG_ID>?fields=business_discovery.username(<name>){username,...}
//   Requires instagram_basic + instagram_manage_insights +
//   pages_read_engagement. Gated behind
//   INSTAGRAM_BUSINESS_DISCOVERY_ENABLED=true.

const GRAPH = 'https://graph.facebook.com/v21.0'

function token() {
  return (process.env.INSTAGRAM_ACCESS_TOKEN || '').trim().replace(/^Bearer\s+/i, '')
}
function igUserId() {
  return (process.env.INSTAGRAM_USER_ID || '').trim()
}

export async function lookupInstagramHashtag(
  name: string,
): Promise<{ id: string; name: string } | null> {
  if (process.env.INSTAGRAM_HASHTAG_SEARCH_ENABLED !== 'true') return null
  const clean = name.replace(/^#/, '').trim().toLowerCase()
  if (!/^[a-z0-9_]{2,50}$/.test(clean) || !token() || !igUserId()) return null
  try {
    const url = `${GRAPH}/ig_hashtag_search?user_id=${encodeURIComponent(igUserId())}&q=${encodeURIComponent(clean)}&access_token=${encodeURIComponent(token())}`
    const res = await fetch(url, { cache: 'no-store' })
    const data: any = await res.json().catch(() => null)
    const id = data?.data?.[0]?.id
    if (!res.ok || !id) {
      console.error('ig_hashtag_search failed:', data?.error?.message || res.status)
      return null
    }
    return { id: String(id), name: clean }
  } catch (e) {
    console.error('ig_hashtag_search error:', e)
    return null
  }
}

export async function lookupInstagramBusiness(
  username: string,
): Promise<{ username: string; name?: string } | null> {
  if (process.env.INSTAGRAM_BUSINESS_DISCOVERY_ENABLED !== 'true') return null
  const clean = username.replace(/^@/, '').trim().toLowerCase()
  if (!/^[a-z0-9._]{1,30}$/.test(clean) || !token() || !igUserId()) return null
  try {
    const fields = `business_discovery.username(${clean}){username,name}`
    const url = `${GRAPH}/${encodeURIComponent(igUserId())}?fields=${encodeURIComponent(fields)}&access_token=${encodeURIComponent(token())}`
    const res = await fetch(url, { cache: 'no-store' })
    const data: any = await res.json().catch(() => null)
    const found = data?.business_discovery
    if (!res.ok || !found?.username) {
      console.error('business_discovery failed:', data?.error?.message || res.status)
      return null
    }
    return { username: String(found.username), name: found.name }
  } catch (e) {
    console.error('business_discovery error:', e)
    return null
  }
}
