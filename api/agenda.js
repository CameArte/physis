import { load, json } from './_lib.js';

// Público: horario y horarios ocupados (sin datos de pacientes)
export async function GET() {
  try {
    const d = await load();
    return json({ cfg: d.cfg, ocupados: d.ocupados });
  } catch (e) {
    return json({ error: 'No se pudo leer la agenda' }, 500);
  }
}
