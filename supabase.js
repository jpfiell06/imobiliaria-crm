// Conexão do site com o Supabase.
// Use APENAS a chave publicável aqui. Nunca coloque a chave secret.

const SUPABASE_URL = "https://tazvbwtefveitfhtwwow.supabase.co";
const SUPABASE_CHAVE_PUBLICAVEL = "sb_publishable_v3qUjBBROpnQZpdG_wSa1w_DrIhbVv5";

// A biblioteca do Supabase é carregada antes, pelo HTML (CDN).
window.clienteSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_CHAVE_PUBLICAVEL
);
