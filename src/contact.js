import { profile } from './personal-content.js';
export const contactEmail=profile.email;
export const contactPhone=profile.phone;
export const socialLinks=[
  {name:'GitHub',handle:'davidngo239',url:'https://github.com/davidngo239'},
  {name:'LinkedIn',handle:'David Ngo',url:'https://www.linkedin.com/in/davidngo239/'},
  {name:'Facebook',handle:'davidngo239',url:'https://www.facebook.com/davidngo239/'},
  {name:'Instagram',handle:'davidngo239',url:'https://www.instagram.com/davidngo239/'},
  {name:'Website',handle:'anhdevcapital.com',url:'https://anhdevcapital.com/'},
];
// Public browser configuration reused from cv.anhdevcapital.com; not an API secret.
export const emailService={service_id:'service_lkqgi5a',template_id:'template_2vnop2l',user_id:'9XqmkJ1n8PhoB3gYI'};
export function contactPayload({name,email,phone='',subject='',message}) {
  const from_name=name.trim(),from_email=email.trim(),body=message.trim();
  if(!from_name||from_name.length>100||!/^\S+@\S+\.\S+$/.test(from_email)||from_email.length>254||!body||body.length>1800||subject.length>160||phone.length>40)throw new Error('Please check your name, email and message.');
  return {...emailService,template_params:{
    from_name,from_email,from_phone:phone.trim()||'Not provided',
    to_name:'Dilys Ngo',to_email:'contact@anhdevcrypto.com',
    message:`${subject.trim()?`Subject: ${subject.trim()}\n\n`:''}${body}`,
  }};
}
export async function sendContact(fields,request=fetch) {
  const payload=contactPayload(fields);
  const response=await request('https://api.emailjs.com/api/v1.0/email/send',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(20000),
  });
  if(!response.ok)throw new Error(response.status===429?'Too many messages right now. Please wait and try again.':'Your message could not be sent. Please try again or email me directly.');
}
