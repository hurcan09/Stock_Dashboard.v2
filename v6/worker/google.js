const query=(db,sql,...values)=>db.prepare(sql).bind(...values);
const cookie=(value,age)=>'ege_google='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age;
const redirect=(location,value='',age=0)=>new Response(null,{status:303,headers:{
 Location:location,'Set-Cookie':cookie(value,age),'Cache-Control':'no-store','Referrer-Policy':'no-referrer'
}});
const fail=(error,status)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
export function googleEnabled(env){
 return Boolean(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET&&env.GOOGLE_REDIRECT_URI);
}
export async function googleAuth(req,env,path,{random,digest,memberships,establishSession,accounts}){
 const db=env.DB;
 const pending=(req.headers.get('Cookie')||'').match(/(?:^|;\s*)ege_google=([a-f0-9]{64})(?:;|$)/)?.[1];
 if(!googleEnabled(env))return fail('Google girişi bu sunucuda yapılandırılmamış.',503);
 const client=env.GOOGLE_CLIENT_ID,uri=env.GOOGLE_REDIRECT_URI;
 if(path==='/api/google/start'&&req.method==='GET'){
  const state=random(32);
  const params=new URLSearchParams({client_id:client,redirect_uri:uri,response_type:'code',scope:'openid email profile',state,prompt:'select_account'});
  return redirect('https://accounts.google.com/o/oauth2/v2/auth?'+params,state,600);
 }
 if(path==='/api/google/callback'&&req.method==='GET'){
  const params=new URL(req.url).searchParams;
  if(!pending||params.get('state')!==pending||!params.get('code'))return redirect('/?google=error');
  try{
   const tokens=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({
    code:params.get('code'),client_id:client,client_secret:env.GOOGLE_CLIENT_SECRET,redirect_uri:uri,grant_type:'authorization_code'
   }),signal:AbortSignal.timeout(10000)});
   if(!tokens.ok)return redirect('/?google=error');
   const {access_token}=await tokens.json();
   if(!access_token)return redirect('/?google=error');
   const info=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+access_token},signal:AbortSignal.timeout(10000)});
   if(!info.ok)return redirect('/?google=error');
   const {sub,email:address,email_verified,name}=await info.json();
   const email=typeof address==='string'?address.trim().toLowerCase():'';
   if(email_verified!==true||typeof sub!=='string'||!sub||sub.length>255||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return redirect('/?google=error');
   const existing=await query(db,'SELECT member FROM v6_google_accounts WHERE subject=?',sub).first();
   if(existing)return establishSession(existing.member,'Google ile giriş yaptı',true);
   if(accounts.some(a=>a.email===email)||await query(db,'SELECT id FROM members WHERE email=?',email).first())return redirect('/?google=existing');
   const ticket=random(32);
   await db.batch([
    query(db,'DELETE FROM v6_google_pending WHERE expires<=?',Date.now()),
    query(db,'INSERT INTO v6_google_pending VALUES(?,?,?,?,?)',await digest(ticket),sub,email,String(name||'').trim().slice(0,80)||email.slice(0,80),Date.now()+600000)
   ]);
   return redirect('/?google=finish',ticket,600);
  }catch{return redirect('/?google=error');}
 }
 if(path==='/api/google/finish'&&req.method==='POST'){
  if(!pending||req.headers.get('X-Ege-Request')!=='1')return fail('Google kaydını yeniden başlatın.',403);
  const key=await digest(pending);
  const identity=await query(db,'SELECT * FROM v6_google_pending WHERE token=? AND expires>?',key,Date.now()).first();
  if(!identity)return fail('Google kaydının süresi doldu.',403);
  const data=await req.json().catch(()=>null);
  const company=String(data?.companyName||'').trim(),invite=String(data?.inviteCode||'').trim();
  if(company.length>100||Boolean(company)===Boolean(invite))return fail('Şirket adı girin veya davet kodu kullanın.',400);
  if(company&&!['manual','count'].includes(data.tracking))return fail('Takip yöntemini seçin.',400);
  const id=crypto.randomUUID();
  const changes=company?memberships.create(id,company,data.tracking):await memberships.accept(invite,identity.email,id);
  if(!changes)return fail('Davet geçersiz, kullanılmış veya bu e-postaya ait değil.',403);
  try{
   await db.batch([
    query(db,'INSERT INTO members VALUES(?,?,?,?,?)',id,identity.email,identity.name,random(16),random(32)),
    query(db,'INSERT INTO v6_google_accounts VALUES(?,?)',identity.subject,id),
    ...changes,query(db,'DELETE FROM v6_google_pending WHERE token=?',key)
   ]);
  }catch{return fail('Hesap oluşturulamadı. E-posta veya daveti kontrol edin.',409);}
  return establishSession(id,'Google ile hesap oluşturdu',false);
 }
 return fail('İşlem bulunamadı.',404);
}
