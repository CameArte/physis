import { checkPassword, makeToken, json } from './_lib.js';

export async function POST(request) {
  let body = {};
  try { body = await request.json(); } catch (e) {}
  if (!checkPassword(body.password)) {
    await new Promise((r) => setTimeout(r, 800));
    return json({ error: 'Contraseña incorrecta' }, 401);
  }
  return json({ token: makeToken() });
}
