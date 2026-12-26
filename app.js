import {wedding,photos,sampleWishes} from './data.js?v=20261226fix';
import './scroll-motion.js?v=20261226fix';
const $=selector=>document.querySelector(selector);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cover=$('#cover'),main=$('#invitation'),scene=$('#keepsake-scene'),musicToggle=$('#music-toggle');
const RSVP_ENDPOINT=wedding.rsvpEndpoint||'';
let isOpen=false,toastTimer,lightboxIndex=0,lastPhotoTrigger,visibleWishes=5;

const bgAudio=new Audio('./assets/honey-bee-orchestral.mp3?v=20261222');
bgAudio.loop=true;bgAudio.volume=0.5;bgAudio.preload='none';
let musicStarted=false,musicUserPaused=false,musicAutoPaused=false;
function syncMusicButton(){if(!musicToggle)return;const playing=!bgAudio.paused&&!bgAudio.muted;musicToggle.hidden=!musicStarted;musicToggle.setAttribute('aria-pressed',String(playing));musicToggle.setAttribute('aria-label',playing?'Matikan musik':'Aktifkan musik');musicToggle.textContent=playing?'♪':'✕'}
function isWindowUnfocused(){return document.hidden||(typeof document.hasFocus==='function'&&!document.hasFocus())}
function pauseMusicForUnfocus(){if(!bgAudio.paused){musicAutoPaused=!musicUserPaused&&!bgAudio.muted;bgAudio.pause()}}
function resumeMusicOnFocus(){if(!musicStarted||musicUserPaused||!musicAutoPaused||isWindowUnfocused())return;musicAutoPaused=false;if(bgAudio.paused&&!bgAudio.muted){const p=bgAudio.play();if(p&&p.catch)p.catch(()=>{})}}
function startMusic(){if(musicStarted)return;musicStarted=true;musicUserPaused=false;musicAutoPaused=false;bgAudio.muted=false;syncMusicButton();if(isWindowUnfocused()){musicAutoPaused=true;return}const p=bgAudio.play();if(p&&p.then){p.then(()=>{if(isWindowUnfocused()){musicAutoPaused=!musicUserPaused&&!bgAudio.muted;bgAudio.pause()}}).catch(()=>{})}}
bgAudio.addEventListener('play',syncMusicButton);
bgAudio.addEventListener('pause',syncMusicButton);
window.addEventListener('blur',()=>{if(document.activeElement&&document.activeElement.tagName==='IFRAME')return;pauseMusicForUnfocus()});
window.addEventListener('pagehide',pauseMusicForUnfocus);
window.addEventListener('focus',resumeMusicOnFocus);
window.addEventListener('pageshow',resumeMusicOnFocus);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseMusicForUnfocus();else resumeMusicOnFocus()});
if(musicToggle){musicToggle.addEventListener('click',()=>{if(bgAudio.paused||bgAudio.muted){musicStarted=true;musicUserPaused=false;musicAutoPaused=false;bgAudio.muted=false;const p=bgAudio.play();if(p&&p.catch)p.catch(()=>{})}else{musicUserPaused=true;musicAutoPaused=false;bgAudio.pause()}syncMusicButton()})}

const storageKey='inv-jihan-widi:rsvp:v1';
const wishesCacheKey='inv-jihan-widi:wishes:v1';
let savedResponse=null,remoteWishes=null;
try{const parsed=JSON.parse(localStorage.getItem(storageKey)||'null');if(parsed&&typeof parsed.name==='string')savedResponse=parsed}catch{}
try{const cached=JSON.parse(localStorage.getItem(wishesCacheKey)||'null');if(Array.isArray(cached))remoteWishes=cached}catch{}

const params=new URLSearchParams(location.search);
const guestParam=params.get('to')?.trim()||'';
const uidParam=params.get('uid')?.trim()||'';
let originalGuestName=guestParam;

if(guestParam){
 $('#cover-guest').textContent=guestParam;
 $('#guest-name').value=guestParam;
}

const revealObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('is-visible');revealObserver.unobserve(entry.target)}}},{threshold:.08,rootMargin:'0px 0px -30px 0px'});
function showToast(message){clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').classList.add('is-visible');toastTimer=setTimeout(()=>$('#toast').classList.remove('is-visible'),3500)}

let openingRun=0,hasRevealed=false;
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function revealInvitation(immediate=false){
 if(hasRevealed)return;hasRevealed=true;
 main.inert=false;main.removeAttribute('aria-hidden');main.tabIndex=-1;main.focus({preventScroll:true});
 document.body.classList.remove('is-closed');cover.classList.add('is-open');cover.dataset.phase='hero';
 $('#skip-opening').hidden=true;
 document.querySelectorAll('.reveal').forEach(el=>revealObserver.observe(el));
 setTimeout(()=>{cover.hidden=true},immediate||reduced?20:800);
 requestAnimationFrame(()=>{scene.classList.add('is-revealed')});
}
let openStartTime=0;
async function openInvitation(){
 if(isOpen)return;isOpen=true;openStartTime=Date.now();const run=++openingRun;
 startMusic();
 $('#open-invitation').disabled=true;cover.classList.add('is-opening');cover.dataset.phase='opening';
 if(reduced){revealInvitation(true);return}
 $('#skip-opening').hidden=false;
 await pause(850);if(run!==openingRun)return;
 cover.classList.add('is-letter-visible');$('#cover-letter').removeAttribute('aria-hidden');
 await pause(750);if(run!==openingRun)return;cover.dataset.phase='letter';
 await pause(600);if(run!==openingRun)return;
 cover.classList.add('is-fading-black');cover.dataset.phase='black';
 await pause(500);if(run!==openingRun)return;
 revealInvitation();
}
function handleCoverTap(e){
 if(e.target.closest('#skip-opening'))return;
 if(!isOpen){
  openInvitation();
 }else if(!hasRevealed&&Date.now()-openStartTime>400){
  openingRun++;cover.classList.add('is-fading-black');revealInvitation(true);
 }
}
cover.addEventListener('click',handleCoverTap);
$('#skip-opening').addEventListener('click',e=>{e.stopPropagation();startMusic();openingRun++;cover.classList.add('is-fading-black');revealInvitation(true)});
$('#replay-keepsake').addEventListener('click',()=>{if(reduced)return;scene.classList.add('is-resetting');scene.classList.remove('is-revealed');requestAnimationFrame(()=>requestAnimationFrame(()=>{scene.classList.remove('is-resetting');scene.classList.add('is-revealed')}))});

function updateCountdown(){const diff=Math.max(0,new Date(wedding.start).getTime()-Date.now()),seconds=Math.floor(diff/1000);const values={days:Math.floor(seconds/86400),hours:Math.floor(seconds/3600)%24,minutes:Math.floor(seconds/60)%60,seconds:seconds%60};Object.entries(values).forEach(([key,value])=>$('#count-'+key).textContent=String(value).padStart(2,'0'))}
updateCountdown();const countdownTimer=setInterval(updateCountdown,1000);window.addEventListener('pagehide',()=>clearInterval(countdownTimer),{once:true});

document.querySelectorAll('.calendar-action').forEach(button=>button.addEventListener('click',()=>{
 const url=new URL('https://calendar.google.com/calendar/render');
 Object.entries({
  action:'TEMPLATE',
  text:`Pernikahan ${wedding.groom.nickname} & ${wedding.bride.nickname}`,
  dates:'20270117T010000Z/20270117T070000Z',
  ctz:'Asia/Jakarta',
  location:`${wedding.venue}, ${wedding.address}`,
  details:`Pernikahan Muh. Jihan Panani & Widi Ayuni Maulidia. Akad Nikah: 08.00 WIB | Resepsi: 10.00 WIB s/d Selesai.`
 }).forEach(([key,value])=>url.searchParams.set(key,value));
 window.open(url.href,'_blank','noopener,noreferrer');
}));

const copyFallback=text=>{
 const ta=document.createElement('textarea');
 ta.value=text;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.top='-9999px';ta.style.opacity='0';
 document.body.appendChild(ta);ta.focus();ta.select();ta.setSelectionRange(0,text.length);
 let ok=false;try{ok=document.execCommand('copy')}catch{}
 document.body.removeChild(ta);
 return ok;
};
document.querySelectorAll('.copy-account,#copy-account').forEach(btn=>{
 let copyTimer;
 btn.addEventListener('click',async()=>{
  const isAddress=btn.dataset.copyType==='address';
  const text=btn.dataset.copy||btn.dataset.account||wedding.account||'';
  if(!text)return;
  let copied=false;
  if(navigator.clipboard&&navigator.clipboard.writeText){
   try{
    copied=await Promise.race([
     navigator.clipboard.writeText(text).then(()=>true).catch(()=>false),
     new Promise(r=>setTimeout(()=>r(false),300))
    ]);
   }catch{copied=false}
  }
  if(!copied)copied=copyFallback(text);
  const label=btn.querySelector('span');
  if(label){
   if(!label.dataset.defaultText)label.dataset.defaultText=label.textContent;
   clearTimeout(copyTimer);
   label.textContent='Tersalin';
   copyTimer=setTimeout(()=>{label.textContent=label.dataset.defaultText||(isAddress?'Salin Alamat':'Salin Nomor')},2400);
  }
  showToast(copied?(isAddress?'Alamat pengiriman berhasil disalin.':'Nomor rekening berhasil disalin.'):text);
 });
});

function showPhoto(index){lightboxIndex=(index+photos.length)%photos.length;$('#lightbox-photo').src=photos[lightboxIndex].src;$('#lightbox-photo').alt=photos[lightboxIndex].alt;$('#photo-count').textContent=`${lightboxIndex+1} / ${photos.length}`}
document.querySelectorAll('[data-photo]').forEach(button=>button.addEventListener('click',()=>{lastPhotoTrigger=button;showPhoto(Number(button.dataset.photo));$('#photo-dialog').showModal()}));
function closePhoto(){$('#photo-dialog').close();lastPhotoTrigger?.focus({preventScroll:true})}
$('#close-photo').addEventListener('click',closePhoto);$('#prev-photo').addEventListener('click',()=>showPhoto(lightboxIndex-1));$('#next-photo').addEventListener('click',()=>showPhoto(lightboxIndex+1));
$('#photo-dialog').addEventListener('keydown',event=>{if(event.key==='ArrowLeft'){event.preventDefault();showPhoto(lightboxIndex-1)}if(event.key==='ArrowRight'){event.preventDefault();showPhoto(lightboxIndex+1)}});
$('#photo-dialog').addEventListener('close',()=>lastPhotoTrigger?.focus({preventScroll:true}));

function syncAttendance(){const attending=$('input[name="attendance"]:checked').value==='yes';$('#guest-count-field').hidden=!attending;$('#guest-count').disabled=!attending}
document.querySelectorAll('input[name="attendance"]').forEach(input=>input.addEventListener('change',syncAttendance));

function prefill(response){
 $('#guest-name').value=response.wishName||response.name||'';
 $('input[name="attendance"][value="'+(response.attendance==='no'?'no':'yes')+'"]').checked=true;
 $('#guest-count').value=String(Math.min(4,Math.max(1,Number(response.pax||1))));
 $('#guest-message').value=response.message||'';
 syncAttendance();
}
if(savedResponse&&(!uidParam||savedResponse.uid===uidParam)){
 prefill(savedResponse);
 if(guestParam&&!savedResponse.wishName)$('#guest-name').value=guestParam;
}

async function lookupGuestByUid(uid){
 if(!RSVP_ENDPOINT||!uid)return;
 try{
  const sep=RSVP_ENDPOINT.includes('?')?'&':'?';
  const res=await fetch(`${RSVP_ENDPOINT}${sep}uid=${encodeURIComponent(uid)}&_t=${Date.now()}`,{method:'GET',cache:'no-store',headers:{Accept:'application/json'}});
  if(!res.ok)return;
  const data=await res.json();
  if(!data||!data.found)return;
  const officialName=(data.officialName||data.guestName||data.name||'').trim();
  if(officialName){
   originalGuestName=officialName;
   $('#cover-guest').textContent=officialName;
  }
  const formName=(data.wishName||'').trim()||officialName;
  if(formName)$('#guest-name').value=formName;
  if(data.attendance==='attending'||data.attendance==='not_attending'){
   $('input[name="attendance"][value="'+(data.attendance==='not_attending'?'no':'yes')+'"]').checked=true;
   syncAttendance();
  }
  if(data.pax||data.guestCount){
   const p=Number(data.pax||data.guestCount);
   if(p>=1&&p<=4)$('#guest-count').value=String(p);
  }
  if(typeof data.message==='string'&&data.message.trim()){
   $('#guest-message').value=data.message.trim();
  }
 }catch(err){console.warn('Guest UID lookup failed:',err)}
}

function renderWishes(){
 const source=Array.isArray(remoteWishes)?remoteWishes:[...(savedResponse?.message?[savedResponse]:[]),...sampleWishes];
 const rows=source.filter(row=>row&&typeof row.message==='string'&&row.message.trim().length>0);
 const list=$('#wishes-list');
 list.replaceChildren();
 if(!rows.length){
  const empty=document.createElement('p');
  empty.className='wishes-empty';
  empty.textContent='Belum ada ucapan. Jadilah yang pertama mengirimkan doa hangat untuk Jihan & Widi.';
  list.append(empty);
  $('#more-wishes').hidden=true;
  return;
 }
 for(const row of rows.slice(0,visibleWishes)){
  const article=document.createElement('article');
  article.className='wish';
  const head=document.createElement('div');
  head.className='wish-heading';
  const name=document.createElement('h4');
  name.textContent=((row.wishName&&String(row.wishName).trim())||row.displayName||row.name||'Tamu').trim();
  head.append(name);
  if(row.date){
   const d=new Date(row.date);
   if(!Number.isNaN(d.getTime())){
    const time=document.createElement('time');
    time.dateTime=row.date;
    time.textContent=d.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
    head.append(time);
   }
  }
  const text=document.createElement('p');
  text.textContent=row.message;
  article.append(head,text);
  list.append(article);
 }
 $('#more-wishes').hidden=rows.length<=visibleWishes;
}

async function fetchRemoteWishes(){
 if(!RSVP_ENDPOINT){renderWishes();return}
 try{
  const sep=RSVP_ENDPOINT.includes('?')?'&':'?';
  const res=await fetch(`${RSVP_ENDPOINT}${sep}_t=${Date.now()}`,{method:'GET',cache:'no-store',headers:{Accept:'application/json'}});
  if(!res.ok)return;
  const rawList=await res.json();
  if(!Array.isArray(rawList))return;
  const mapped=rawList.map(item=>({
   uid:item.uid||item.id||'',
   name:((item.wishName&&String(item.wishName).trim())||item.name||item.guestName||'Tamu').trim(),
   message:String(item.message||item.rsvp_message||'').trim(),
   date:item.createdAt||item.created_at||'',
   attendance:(item.rsvpStatus==='attending'||item.attendance==='yes')?'yes':'no'
  })).filter(item=>item.message.length>0);
  remoteWishes=mapped;
  try{localStorage.setItem(wishesCacheKey,JSON.stringify(mapped))}catch{}
  renderWishes();
 }catch(err){
  console.warn('Could not fetch wishes from Google Sheet:',err);
  renderWishes();
 }
}

renderWishes();
fetchRemoteWishes();
if(uidParam)lookupGuestByUid(uidParam);

$('#more-wishes').addEventListener('click',()=>{visibleWishes+=5;renderWishes()});

$('#rsvp-form').addEventListener('submit',async event=>{
 event.preventDefault();
 const form=event.currentTarget;
 if(!form.reportValidity())return;
 const submit=form.querySelector('button[type="submit"]');
 if(submit.disabled)return;

 const values=new FormData(form);
 const currentName=String(values.get('name')||'').trim();
 const attendance=values.get('attendance')==='no'?'no':'yes';
 const attending=attendance==='yes';
 const pax=attending?Number(values.get('pax')||1):0;
 const message=String(values.get('message')||'').trim();

 if(!currentName){$('#guest-name').focus();return}

 submit.disabled=true;
 submit.textContent='Mengirim…';

 const officialName=(originalGuestName||guestParam||'').trim();
 const isNameChanged=Boolean(officialName&&officialName.toLowerCase()!==currentName.toLowerCase());
 const activeUid=uidParam||(savedResponse?.uid&&(!officialName||savedResponse.originalName===officialName)?savedResponse.uid:undefined);

 const payload={
  uid:activeUid,
  name:officialName||currentName,
  guestName:officialName||currentName,
  wishName:isNameChanged?currentName:'',
  senderName:currentName,
  attendance,
  rsvpStatus:attending?'attending':'not_attending',
  guestCount:pax,
  guest_count:pax,
  pax,
  message,
  rsvp_message:message
 };

 let returnedUid=activeUid||'';
 if(RSVP_ENDPOINT){
  try{
   const res=await fetch(RSVP_ENDPOINT,{
    method:'POST',
    headers:{'Content-Type':'text/plain;charset=utf-8'},
    body:JSON.stringify(payload)
   });
   if(!res.ok)throw new Error(`HTTP ${res.status}`);
   const result=await res.json().catch(()=>({status:'success'}));
   if(result&&result.status==='error')throw new Error(result.message||'Gagal menyimpan RSVP');
   if(result?.data?.uid)returnedUid=String(result.data.uid);
  }catch(err){
   console.error('RSVP POST failed:',err);
   showToast('Gagal mengirim konfirmasi. Mohon periksa koneksi dan coba lagi.');
   submit.disabled=false;
   submit.textContent='Kirim Konfirmasi';
   return;
  }
 }

 const response={
  uid:returnedUid,
  name:officialName||currentName,
  originalName:officialName||currentName,
  wishName:isNameChanged?currentName:'',
  displayName:currentName,
  attendance,
  pax:attending?pax:1,
  message,
  date:new Date().toISOString()
 };
 savedResponse=response;
 try{localStorage.setItem(storageKey,JSON.stringify(response))}catch{}

 await fetchRemoteWishes();

 $('#success-name').textContent=currentName;
 $('#success-message').textContent=attending
  ?'Kami sangat berbahagia dapat merayakan hari istimewa ini bersama Anda. Sampai jumpa di Cianjur!'
  :'Terima kasih telah mengabarkan. Doa dan restu Anda sangat berarti bagi kami.';
 form.hidden=true;
 $('#rsvp-success').hidden=false;
 $('#rsvp-success').focus({preventScroll:true});
 showToast('Terima kasih! Konfirmasi kehadiran & ucapan Anda telah tersimpan.');
 submit.disabled=false;
 submit.textContent='Kirim Konfirmasi';
});
$('#edit-rsvp').addEventListener('click',()=>{$('#rsvp-success').hidden=true;$('#rsvp-form').hidden=false;$('#guest-name').focus({preventScroll:true})});

$('#open-invitation').disabled=false;
document.documentElement.dataset.invitationReady='true';
window.dispatchEvent(new Event('wedding-ready'));
