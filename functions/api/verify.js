// Verifica pagamento Stripe per la pagina di ringraziamento.
export async function onRequestGet({request,env}){
  const id=new URL(request.url).searchParams.get("session_id")||"";
  if(!env.STRIPE_SECRET_KEY||!/^cs_(live|test)_[A-Za-z0-9]+$/.test(id))
    return Response.json({paid:false},{status:400});
  const r=await fetch("https://api.stripe.com/v1/checkout/sessions/"+id,
    {headers:{Authorization:"Bearer "+env.STRIPE_SECRET_KEY}});
  if(!r.ok)return Response.json({paid:false},{status:502});
  const s=await r.json();
  return Response.json({paid:s.payment_status==="paid",amount:(s.amount_total||0)/100,metadata:s.metadata||{}});
}
