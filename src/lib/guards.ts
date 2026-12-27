import "server-only";
import { canShow, family } from "./family";
import { ApiError } from "./http";
import { getChecked } from "./steam";

/** Garante que o jogo existe na Steam e passa no filtro (ou já é da família). */
export async function assertGame(appid: number) {
  const f = await family();
  if (f.owned.has(appid) && !f.blocked.has(appid)) return;
  const item = (await getChecked([appid])).get(appid);
  if (!item || !canShow(f, item)) throw new ApiError(404, "Esse jogo não está disponível aqui");
}
