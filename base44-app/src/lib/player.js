// The name other players see.
export function displayName(user) {
  if (!user) return "Speler";
  const n = (user.nickname || user.full_name || (user.email || "").split("@")[0] || "Speler").trim();
  return n.slice(0, 20) || "Speler";
}

export const ROOM_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
