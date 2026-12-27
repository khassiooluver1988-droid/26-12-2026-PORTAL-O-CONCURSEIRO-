import { BANK } from "./bank.ts";
const bank = BANK;
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"GET, POST, OPTIONS"};
const json = (obj, status=200) => new Response(JSON.stringify(obj),{status,headers:{...cors,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const counts = {1:{"Linguagens":40,"Humanas":45},2:{"Natureza":45,"Matemática":45}};
function shuffle(arr) { const a=[...arr]; for(let j=a.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[a[j],a[k]]=[a[k],a[j]];}return a; }
function plan(day,lang) { if(day===1&&["Inglês","Espanhol"].includes(lang))return [[lang,5],...Object.entries(counts[1])];if(day===2)return Object.entries(counts[2]);return null; }
function select(area,n){return shuffle(bank[area].map((q,i)=>({id:area+":"+i,k:area,q:q.q,options:shuffle(q.a)}))).slice(0,n);}
const TABLE="enem_med_orders";
const API_BASE=Deno.env.get("SUPABASE_URL"), SERVICE_KEY=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const dbHeaders=()=>({"apikey":SERVICE_KEY,"Authorization":"Bearer "+SERVICE_KEY,"Content-Type":"application/json","Prefer":"return=representation"});
async function db(path,method="GET",body){
 const r=await fetch(API_BASE+"/rest/v1/"+path,{method,headers:dbHeaders(),...(body===undefined?{}:{body:JSON.stringify(body)})});
 if(!r.ok){const e=new Error("Database request failed");e.httpStatus=r.status;throw e;}
 return r.status===204?[]:await r.json();
}
async function hashToken(token){
 if(typeof token!=="string"||!/^[0-9a-f]{64}$/.test(token))return null;
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token))),v=>v.toString(16).padStart(2,"0")).join("");
}
async function findOrder(hash){return (await db(TABLE+"?access_hash=eq."+hash+"&select=id,status,payment_reference,amount_cents&limit=1"))[0]??null;}
const state=o=>({orderId:o.id,status:o.status,amountCents:o.amount_cents});
async function accountOrder(token){
 if(typeof token!=="string" || !token || token.length>12000)return null;
 const response=await fetch(API_BASE+"/auth/v1/user",{headers:{apikey:Deno.env.get("SUPABASE_ANON_KEY"),Authorization:"Bearer "+token}});
 if(response.status===401||response.status===403)return null;
 if(!response.ok)throw Error("Auth unavailable");
 const user=await response.json();
 if(!user.email_confirmed_at||!user.email||user.is_anonymous)return null;
 const address=encodeURIComponent(user.email.trim().toLowerCase());
 return (await db(TABLE+"?email=eq."+address+"&status=eq.paid&amount_cents=eq.499&select=id,status,amount_cents&limit=1"))[0]??null;
}
async function checkoutAction(body){
 const hash=await hashToken(body.accessCode);
 if(!hash)return json({error:"Código de acesso inválido."},401);
 let order=await findOrder(hash);
 if(body.action==="create-order"){
  if(order)return json(state(order));
  const name=typeof body.name==="string"?body.name.trim():"";
  const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
  const phone=typeof body.phone==="string"?body.phone.replace(/\D/g,""):"";
  if(name.length<2||name.length>120||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^[0-9]{10,13}$/.test(phone))return json({error:"Confira os dados de cadastro."},400);
  const since=new Date(Date.now()-86400000).toISOString();
  const recent=await db(TABLE+"?email=eq."+encodeURIComponent(email)+"&created_at=gte."+encodeURIComponent(since)+"&select=id&limit=5");
  if(recent.length>=5)return json({error:"Limite de pedidos atingido. Use um código de acesso existente."},429);
  try{[order]=await db(TABLE,"POST",{access_hash:hash,full_name:name,email,phone,amount_cents:499});}
  catch(e){if(e.httpStatus===409){order=await findOrder(hash);if(!order)throw e;}else throw e;}
  return json(state(order),201);
 }
 if(!order)return json({error:"Pedido não localizado. Confira o código."},404);
 if(body.action==="payment-status")return json(state(order));
 if(body.action==="submit-payment"){
  if(order.status==="paid")return json(state(order));
  if(order.status==="cancelled")return json({error:"Pedido cancelado."},409);
  const ref=typeof body.reference==="string"?body.reference.trim():"";
  if(!/^E[A-Za-z0-9]{31}$/.test(ref))return json({error:"Informe o ID E2E de 32 caracteres, iniciado por E, no comprovante Pix."},400);
  if(order.status==="submitted")return json(state(order));
  try{const updated=await db(TABLE+"?id=eq."+order.id+"&status=eq.pending","PATCH",{status:"submitted",payment_reference:ref,submitted_at:new Date().toISOString()});return json(state(updated[0]??await findOrder(hash)));}
  catch(e){if(e.httpStatus===409)return json({error:"Não foi possível registrar esse ID. Verifique o comprovante e contate o responsável se necessário."},409);throw e;}
 }
 return null;
}

Deno.serve(async (req) => {
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  if(req.method==="GET")return json({service:"enem-med",status:"ok",version:"2.1.0",mode:"experimental",days:[1,2],questionsPerDay:90});
  if(req.method!=="POST")return json({error:"Método inválido."},405);
  try {
    const raw=await req.text(); if(raw.length>45000)return json({error:"Solicitação muito longa."},413);
    const body=JSON.parse(raw);
    if(body.action==="account-status"){
      const account=await accountOrder(body.accountToken);
      return account?json(state(account)):json({error:"Não encontramos pagamento confirmado para esta conta. Confira o e-mail do pedido."},403);
    }
    if(["create-order","payment-status","submit-payment"].includes(body.action))return await checkoutAction(body);
    if(!["start","grade"].includes(body.action))return json({error:"Ação inválida."},400);
    const hash=await hashToken(body.accessCode);
    const order=body.accountToken?await accountOrder(body.accountToken):hash?await findOrder(hash):null;
    if(order?.status!=="paid")return json({error:"Pagamento ainda não confirmado."},402);
    const day=body.day,lang=body.lang,areas=plan(day,lang);
    if(!areas)return json({error:"Dia ou idioma inválido."},400);
    if(body.action==="start")return json({day,durationMinutes:day===1?330:300,questions:areas.flatMap(([area,n])=>select(area,n))});
    if(body.action==="grade"){
      if(!Array.isArray(body.responses)||body.responses.length!==90)return json({error:"Envie as 90 respostas."},400);
      const seen=new Set(), remaining=new Map(areas), results=[],stats={};let score=0;
      for(const row of body.responses){
        if(!row||typeof row.id!=="string"||seen.has(row.id))return json({error:"Questão inválida ou duplicada."},400);
        const match=/^([^:]+):(0|[1-9][0-9]*)$/.exec(row.id);
        if(!match)return json({error:"Identificador inválido."},400);
        const [,area,idx]=match, q=bank[area]?.[Number(idx)];
        if(!remaining.has(area)||remaining.get(area)<=0||!q||(row.answer!==null&&!q.a.includes(row.answer)))return json({error:"Questão ou resposta inválida."},400);
        seen.add(row.id);remaining.set(area,remaining.get(area)-1);
        const correct=q.a[0],ok=row.answer===correct,group=["Inglês","Espanhol"].includes(area)?"Linguagens":area;
        if(ok)score++;
        stats[group]??=[0,0];stats[group][0]+=Number(ok);stats[group][1]++;
        results.push({id:row.id,correct,explanation:q.e});
      }
      if([...remaining.values()].some(n=>n!==0))return json({error:"Distribuição de questões inválida."},400);
      return json({score,total:90,stats,results});
    }
    return json({error:"Ação inválida."},400);
  }catch(e){return json({error:e instanceof SyntaxError?"Solicitação inválida.":"Serviço temporariamente indisponível. Tente novamente."},e instanceof SyntaxError?400:503);}
});
