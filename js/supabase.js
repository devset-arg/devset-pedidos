// Cliente de Supabase para las paginas del personal (caja, ventas, QR).
// Usa la libreria oficial porque maneja sola el login, la renovacion de la sesion y el tiempo real.
// Version fija (2) para que no cambie sola. Si la CDN falla: Supabase > Table Editor.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

// true si la cajera ya ingreso (la sesion se comparte entre caja, ventas y QR).
export async function haySesion() {
  const { data } = await sb.auth.getSession();
  return Boolean(data.session);
}
