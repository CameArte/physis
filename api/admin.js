import { load, save, json, isAdmin, validId, clip } from './_lib.js';

export async function GET(request) {
  if (!isAdmin(request)) return json({ error: 'No autorizado' }, 401);
  return json(await load());
}

export async function POST(request) {
  if (!isAdmin(request)) return json({ error: 'No autorizado' }, 401);
  let b = {};
  try { b = await request.json(); } catch (e) { return json({ error: 'Solicitud inválida' }, 400); }
  const d = await load();
  const id = b.id;
  if (b.accion === 'cita' || b.accion === 'bloquear' || b.accion === 'liberar') {
    if (!validId(id)) return json({ error: 'Horario inválido' }, 400);
    if (b.accion === 'cita') {
      d.ocupados[id] = { tipo: 'cita' };
      d.privado[id] = { paciente: clip(b.paciente, 120), tel: clip(b.tel, 40), nota: clip(b.nota, 300) };
    } else if (b.accion === 'bloquear') {
      d.ocupados[id] = { tipo: 'bloqueado' };
      delete d.privado[id];
    } else {
      delete d.ocupados[id];
      delete d.privado[id];
    }
  } else if (b.accion === 'config') {
    const c = b.cfg || {};
    const horario = {};
    for (let i = 0; i < 7; i++) horario[i] = clip((c.horario || {})[i], 120);
    d.cfg = {
      wa: clip(c.wa, 20).replace(/\D/g, ''),
      dur: [30, 45, 60, 90].includes(+c.dur) ? +c.dur : 60,
      dias: [7, 14, 21, 30].includes(+c.dias) ? +c.dias : 14,
      horario
    };
  } else {
    return json({ error: 'Acción desconocida' }, 400);
  }
  // Borra citas de hace más de 90 días para que el archivo no crezca sin fin
  const limite = new Date(Date.now() - 90 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  for (const k of Object.keys(d.ocupados)) if (k.slice(0, 10) < limite) { delete d.ocupados[k]; delete d.privado[k]; }
  await save(d);
  return json(d);
}
