import { productionEndpoint } from "./proxy-config.js";
export async function judge({ rival, turn, answer, history, signal }) {
  const local = ["localhost","127.0.0.1","[::1]"].includes(location.hostname);
  const endpoint = local ? "./api/debate" : productionEndpoint;
  if (!endpoint) throw Error("Open mic is temporarily unavailable.");
  const result = await fetch(endpoint, {
    method:"POST", headers:{"Content-Type":"application/json"}, signal,
    body:JSON.stringify({caseId:rival.portrait,turn,answer,history:history.map(({answer,nextLine})=>({answer,nextLine}))})
  });
  if (!result.ok) throw Error(result.status===429 ? "The judge is busy. Give it a minute and retry." : "The judge is unavailable. Your counter is still here.");
  return result.json();
}
