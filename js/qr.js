// Pagina para imprimir los QR. Solo funciona con la cajera logueada (la sesion es la misma de caja.html).
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import QRCode from 'https://cdn.jsdelivr.net/npm/qrcode@1/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { linkMesa, esLocal } from './mesas.js';
import { el } from './dom.js';

const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (id) => document.getElementById(id);

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

async function dibujar() {
  const { data: mesas, error } = await sb.from('mesas').select('nombre, codigo').order('id');
  if (error) return avisar('No se pudieron cargar las mesas. Probá de nuevo.');

  const tarjetas = await Promise.all(mesas.map(async (m) => {
    const link = linkMesa(location.href, m.codigo);
    const imagen = await QRCode.toDataURL(link, { width: 300, margin: 1 });
    return el('article', { className: 'tarjeta-qr' },
      el('h2', {}, m.nombre),
      el('img', { src: imagen, alt: `QR para pedir desde ${m.nombre}`, width: 220, height: 220 }),
      el('p', { className: 'grande' }, 'Escaneá para hacer tu pedido'),
      el('p', {}, 'Si no funciona, pedí en caja.'),
      el('p', { className: 'solo-pantalla' }, link),
    );
  }));
  $('tarjetas').replaceChildren(...tarjetas);
}

$('imprimir').onclick = () => print();

$('rotar').onclick = async () => {
  if (!confirm('Los QR impresos van a dejar de funcionar y hay que reimprimirlos. Hacelo con el local cerrado. ¿Seguir?')) return;
  const { error } = await sb.rpc('rotar_codigos');
  if (error) return avisar('No se pudieron cambiar los códigos. No se tocó nada.');
  avisar('Códigos cambiados. Imprimí los QR nuevos y reemplazá los viejos.');
  dibujar();
};

async function iniciar() {
  const { data } = await sb.auth.getSession();
  if (!data.session) return avisar('Primero ingresá en la caja (caja.html) y después volvé a esta página.');
  if (esLocal(location.href)) {
    avisar('Estás en la compu (localhost): estos QR no abren en un celular. Para imprimir los de verdad, usá la página publicada.');
  }
  $('botones').hidden = false;
  dibujar();
}

iniciar();
