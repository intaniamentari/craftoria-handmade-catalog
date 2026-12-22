// Both values are public by design: the browser receives them on every visit, and
// row-level security protects the data. The fallbacks keep a deploy working when the
// host has no settings yet; NEXT_PUBLIC_SUPABASE_* in the environment still win.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://xngeutsmfmadbkvwtsmm.supabase.co";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_r_KjfbswgQOvT11LkXeiGg_TgUYqHMn";
