// Mungibeddu — creazione sessione Stripe Checkout (Cloudflare Pages Function)
// Prezzi verificati lato server: il browser non può alterare i totali.
const ITEMS={"tramonto": {"name": "Tramonto", "price": 11.0}, "patatine": {"name": "Patatine fritte", "price": 3.0}, "patazest": {"name": "Patazest", "price": 4.0}, "twister": {"name": "Patatine twister", "price": 4.0}, "anelli": {"name": "Anelli di cipolla", "price": 4.0}, "crocchette": {"name": "Crocchette di patate", "price": 4.0}, "biancaneve": {"name": "Biancaneve", "price": 5.0}, "tedesca": {"name": "Tedesca", "price": 7.0}, "vulcanica": {"name": "Vulcanica", "price": 7.0}, "norma": {"name": "Norma", "price": 7.5}, "ionica": {"name": "Ionica", "price": 7.5}, "capricciosa": {"name": "Capricciosa", "price": 8.5}, "parmigiana": {"name": "Parmigiana", "price": 8.5}, "vegetariana": {"name": "Vegetariana", "price": 9.0}, "quattro": {"name": "Quattro formaggi", "price": 8.5}, "parma": {"name": "Parma", "price": 10.0}, "carrettiera": {"name": "Carrettiera", "price": 9.0}, "pistacchiosa": {"name": "Pistacchiosa", "price": 10.0}, "versante": {"name": "Versante ovest", "price": 12.0}, "margherita": {"name": "Margherita", "price": 6.0}, "giallognola": {"name": "Giallognola", "price": 7.0}, "inversa": {"name": "Inversa", "price": 6.5}, "provolata": {"name": "Classica provolata", "price": 7.0}, "sfiziusa": {"name": "Sfiziusa", "price": 13.0}, "sbampanti": {"name": "Sbampanti", "price": 13.0}, "curiosa": {"name": "Curiosa", "price": 13.0}, "salatazza": {"name": "Salatazza", "price": 12.0}, "mungibeddu": {"name": "Mungibeddu", "price": 14.0}, "nat50": {"name": "Acqua naturale 50 cl", "price": 1.0}, "nat15": {"name": "Acqua naturale 1,5 l", "price": 2.0}, "friz50": {"name": "Acqua frizzante 50 cl", "price": 1.0}, "friz15": {"name": "Acqua frizzante 1,5 l", "price": 2.0}, "lanna": {"name": "Nda lanna", "price": 2.0}, "buttigghia": {"name": "Nda buttigghia", "price": 3.5}, "canusciuti": {"name": "Birri canusciuti", "price": 3.0}, "putenti": {"name": "Birri putenti", "price": 4.0}, "cca": {"name": "Birri di cca", "price": 5.0}};
const EXTRA={"Cipolla": 1.0, "Cipolletta": 1.0, "Olive nere": 1.0, "Funghi champignon": 1.0, "Melanzane": 1.0, "Zucchine": 1.0, "Peperoni": 1.0, "Patate al forno": 1.0, "Rucola": 1.0, "Pomodoro ciliegino": 1.0, "Friarielli": 1.0, "Radicchio": 1.0, "Uovo": 1.0, "Mozzarella fiordilatte extra": 2.0, "Provola affumicata": 1.5, "Grana padano DOP": 1.5, "Gorgonzola": 1.5, "Ricotta salata": 1.5, "Prosciutto cotto": 1.5, "Salame piccante": 1.5, "Salsiccia": 1.5, "Tonno": 1.5, "Acciughe": 1.5, "Würstel": 1.5, "Bufala DOP": 2.5, "Crudo di Parma": 2.0, "Guanciale croccante": 1.5, "Funghi porcini": 2.0, "Pistacchio": 1.0, "Granella di nocciole": 1.0};
const ZONE={"Milo":1,"Sant'Alfio":1.5,"Zafferana Etnea":1.5,"Altri paesi":2};
const PIZZE=new Set(["tramonto", "biancaneve", "tedesca", "vulcanica", "norma", "ionica", "capricciosa", "parmigiana", "vegetariana", "quattro", "parma", "carrettiera", "pistacchiosa", "versante", "margherita", "giallognola", "inversa", "provolata", "sfiziusa", "sbampanti", "curiosa", "salatazza", "mungibeddu"]);
const SUPP={"Etna":2.5,"Ai cereali":2.5};
const cents=e=>Math.round(e*100);
export async function onRequestPost({request,env}){
  if(!env.STRIPE_SECRET_KEY)return Response.json({error:"Pagamenti online non ancora attivi."},{status:503});
  let body;try{body=await request.json()}catch{return Response.json({error:"Richiesta non valida."},{status:400})}
  const cart=Array.isArray(body.cart)?body.cart:[];
  if(!cart.length||cart.length>30)return Response.json({error:"Carrello vuoto."},{status:400});
  const lines=[];let pizzas=0;
  for(const l of cart){
    const it=ITEMS[l.id];const q=Math.min(20,Math.max(1,parseInt(l.q)||1));
    if(!it)return Response.json({error:"Prodotto non valido."},{status:400});
    let unit=it.price;const desc=[];
    if(PIZZE.has(l.id)){pizzas+=q;if(SUPP[l.imp]){unit+=SUPP[l.imp];desc.push("Impasto "+l.imp)}}
    if(l.extra)for(const[name,n]of Object.entries(l.extra)){if(!(name in EXTRA))return Response.json({error:"Aggiunta non valida."},{status:400});const k=Math.min(3,Math.max(0,parseInt(n)||0));unit+=EXTRA[name]*k;if(k)desc.push("+"+name+(k>1?" x"+k:""))}
    if(Array.isArray(l.senza)&&l.senza.length)desc.push("Senza "+l.senza.slice(0,8).join(", "));
    lines.push({name:it.name,desc:desc.join(" · "),unit,q});
  }
  let fee=0;
  if(body.mode==="domicilio"){const z=ZONE[body.zona];if(z==null)return Response.json({error:"Paese non valido."},{status:400});fee=z*pizzas;
    if(fee>0)lines.push({name:"Consegna a domicilio ("+body.zona+")",desc:pizzas+" pizze",unit:fee,q:1});}
  const origin=new URL(request.url).origin;
  const form=new URLSearchParams();
  form.set("mode","payment");form.set("locale","it");
  form.set("success_url",origin+"/grazie.html?session_id={CHECKOUT_SESSION_ID}");
  form.set("cancel_url",origin+"/#menu");
  lines.forEach((l,i)=>{form.set(`line_items[${i}][quantity]`,String(l.q));
    form.set(`line_items[${i}][price_data][currency]`,"eur");
    form.set(`line_items[${i}][price_data][unit_amount]`,String(cents(l.unit)));
    form.set(`line_items[${i}][price_data][product_data][name]`,l.name);
    if(l.desc)form.set(`line_items[${i}][price_data][product_data][description]`,l.desc);});
  const meta={nome:String(body.nome||"").slice(0,80),modo:String(body.mode||""),zona:String(body.zona||""),
    indirizzo:String(body.indirizzo||"").slice(0,200),orario:String(body.orario||"").slice(0,80),
    note:String(body.note||"").slice(0,300)};
  for(const[k,v]of Object.entries(meta))if(v)form.set("metadata["+k+"]",v);
  const r=await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",
    headers:{Authorization:"Bearer "+env.STRIPE_SECRET_KEY,"Content-Type":"application/x-www-form-urlencoded"},body:form});
  const data=await r.json();
  if(!r.ok||!data.url)return Response.json({error:"Pagamento non avviato, riprova o ordina su WhatsApp."},{status:502});
  return Response.json({url:data.url});
}
