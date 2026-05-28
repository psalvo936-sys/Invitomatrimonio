
(function(){
  const cfg = window.INVITO_CONFIG || {};
  const $ = (s, el=document) => el.querySelector(s);
  const $$ = (s, el=document) => [...el.querySelectorAll(s)];
  const toast = msg => {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window.__toast);
    window.__toast = setTimeout(() => el.classList.remove('show'), 2300);
  };

  function hydrate(){
    $$('[data-config="nome1"]').forEach(el => el.textContent = cfg.coppia?.nome1 || 'Ludovica');
    $$('[data-config="nome2"]').forEach(el => el.textContent = cfg.coppia?.nome2 || 'Sebastiano');
    $$('[data-config="monogramma"]').forEach(el => el.textContent = cfg.coppia?.monogramma || 'L&S');
    $$('[data-config="dataTesto"]').forEach(el => el.textContent = cfg.evento?.dataTesto || '21 Giugno 2027');
    $$('[data-config="venue"]').forEach(el => el.textContent = cfg.evento?.venue || 'Villa Aurea');
    $$('[data-config="indirizzo"]').forEach(el => el.textContent = cfg.evento?.indirizzo || '');
    $$('[data-config="orario"]').forEach(el => el.textContent = cfg.evento?.orario || '');
    $$('[data-config="deadlineRSVP"]').forEach(el => el.textContent = cfg.evento?.deadlineRSVP || '10 Giugno');
    $('#giftText').textContent = cfg.regali?.testo || '';
    $('#mapsLink').href = cfg.evento?.mapsUrl || '#';

    $('#timeline').innerHTML = (cfg.programma || []).map(item => `
      <div class="t-item">
        <div class="t-icon">${item[3] || '•'}</div>
        <div class="t-time">${item[0]}</div>
        <div class="t-copy"><strong>${item[1]}</strong><span>${item[2]}</span></div>
      </div>
    `).join('');

    $('#faqList').innerHTML = (cfg.faq || []).map(item => `
      <div class="faq-item">
        <button type="button">${item[0]}</button>
        <p>${item[1]}</p>
      </div>
    `).join('');

    $$('.faq-item button').forEach(btn => {
      btn.addEventListener('click', () => btn.parentElement.classList.toggle('open'));
    });
  }

  function countdown(){
    const target = new Date(cfg.evento?.dataISO || Date.now()).getTime();
    const els = $$('#countdown strong');
    function tick(){
      const diff = Math.max(0, target - Date.now());
      const vals = [
        Math.floor(diff / 86400000),
        Math.floor(diff / 3600000) % 24,
        Math.floor(diff / 60000) % 60,
        Math.floor(diff / 1000) % 60
      ];
      vals.forEach((v,i) => els[i] && (els[i].textContent = String(v).padStart(2,'0')));
    }
    tick(); setInterval(tick, 1000);
  }

  function openInvite(){
    const env = $('#envelopeScreen');
    env.classList.add('opening');
    document.body.classList.add('lock');
    setTimeout(() => {
      env.classList.add('done');
      $('#site').hidden = false;
      document.body.classList.remove('lock');
      window.scrollTo({top:0, behavior:'instant'});
      startAmbient();
      confetti(90);
      $$('.hero .reveal').forEach(el=>el.classList.add('visible'));
    }, 1450);
  }

  function reveal(){
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if(e.isIntersecting) e.target.classList.add('visible'); });
    }, {threshold:.16});
    $$('.reveal').forEach(el => io.observe(el));
  }

  function saveDate(){
    const start = new Date(cfg.evento?.dataISO || Date.now());
    const end = new Date(start.getTime() + 7 * 60 * 60 * 1000);
    const fmt = d => d.toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z';
    const ics = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Luxury Invite//IT
BEGIN:VEVENT
UID:${Date.now()}@luxury-invite
DTSTAMP:${fmt(new Date())}
DTSTART:${fmt(start)}
DTEND:${fmt(end)}
SUMMARY:Matrimonio ${cfg.coppia?.nome1 || ''} & ${cfg.coppia?.nome2 || ''}
LOCATION:${cfg.evento?.venue || ''}, ${cfg.evento?.indirizzo || ''}
DESCRIPTION:Invito digitale matrimonio
END:VEVENT
END:VCALENDAR`;
    const blob = new Blob([ics], {type:'text/calendar;charset=utf-8'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'save-the-date.ics';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 800);
    toast('Data salvata');
  }

  function openModal(){ $('#rsvpModal').classList.add('open'); $('#rsvpModal').setAttribute('aria-hidden','false'); }
  function closeModal(){ $('#rsvpModal').classList.remove('open'); $('#rsvpModal').setAttribute('aria-hidden','true'); }

  function rsvpText(data){
    return `RSVP matrimonio ${cfg.coppia?.nome1 || ''} & ${cfg.coppia?.nome2 || ''}

Nome: ${data.nome}
Ospiti: ${data.ospiti}
Note: ${data.note || '-'}`;
  }

  function setupRsvp(){
    $('#openRsvp').addEventListener('click', openModal);
    $('#openRsvpQuick').addEventListener('click', openModal);
    $$('[data-close-modal]').forEach(btn => btn.addEventListener('click', closeModal));
    $('#rsvpForm').addEventListener('submit', e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.currentTarget).entries());
      const phone = (cfg.rsvp?.whatsapp || '').replace(/\D/g,'');
      const msg = encodeURIComponent(rsvpText(data));
      if(phone){
        window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
        toast('RSVP pronta su WhatsApp');
      } else {
        toast('Inserisci WhatsApp in config.js');
      }
    });
    $('#emailRsvp').addEventListener('click', () => {
      const data = Object.fromEntries(new FormData($('#rsvpForm')).entries());
      const msg = encodeURIComponent(rsvpText(data));
      window.location.href = `mailto:${cfg.rsvp?.email || ''}?subject=RSVP%20matrimonio&body=${msg}`;
      toast('RSVP pronta via email');
    });
  }

  function setupGift(){
    let open = false;
    $('#revealGift').addEventListener('click', async () => {
      open = true;
      $('#ibanValue').textContent = cfg.regali?.iban || '';
      $('#ibanMeta').innerHTML = `Intestato a: ${cfg.regali?.intestatoA || ''}<br>Causale: ${cfg.regali?.causale || ''}`;
      try {
        await navigator.clipboard.writeText(cfg.regali?.iban || '');
        toast('IBAN copiato');
      } catch(e) {
        toast('IBAN rivelato');
      }
      confetti(70);
    });
  }

  // audio soft ambient
  let audioCtx, osc, gain;
  function startAmbient(){
    if(audioCtx) return;
    try{
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      osc = audioCtx.createOscillator();
      gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 174;
      gain.gain.value = 0.010;
      osc.connect(gain).connect(audioCtx.destination);
      osc.start();
      $('#audioBtn').classList.add('on');
    }catch(e){}
  }
  function stopAmbient(){
    try{gain.gain.value=0; osc.stop(); audioCtx.close();}catch(e){}
    audioCtx = null;
    $('#audioBtn').classList.remove('on');
  }
  $('#audioBtn').addEventListener('click', () => audioCtx ? stopAmbient() : startAmbient());

  // sparkles
  const canvas = $('#sparkles'), ctx = canvas.getContext('2d');
  let W,H,stars=[];
  function resize(){
    const dpr = devicePixelRatio || 1;
    W = canvas.width = innerWidth*dpr;
    H = canvas.height = innerHeight*dpr;
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';
  }
  function initSparkles(){
    resize();
    stars = Array.from({length:90}, () => ({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.6+0.35,a:Math.random()*7,v:Math.random()*0.22+0.05}));
    requestAnimationFrame(draw);
  }
  function draw(){
    ctx.clearRect(0,0,W,H);
    stars.forEach(s => {
      s.y -= s.v*(devicePixelRatio||1);
      s.a += .018;
      if(s.y < -10){ s.y = H+10; s.x = Math.random()*W; }
      ctx.globalAlpha = .16 + Math.sin(s.a)*.13;
      ctx.fillStyle = '#ffd887';
      ctx.beginPath();
      ctx.arc(s.x,s.y,s.r*(devicePixelRatio||1),0,Math.PI*2);
      ctx.fill();
    });
    requestAnimationFrame(draw);
  }

  function confetti(n=80){
    for(let i=0;i<n;i++){
      const el = document.createElement('i');
      el.style.cssText = `position:fixed;left:${Math.random()*100}vw;top:-20px;z-index:190;width:${Math.random()*7+3}px;height:${Math.random()*14+5}px;background:${Math.random()>.45?'#d7ae63':'#fff2d7'};border-radius:2px;pointer-events:none;transform:rotate(${Math.random()*180}deg);animation:fall ${Math.random()*1.6+2.2}s linear forwards`;
      document.body.appendChild(el);
      setTimeout(()=>el.remove(), 4500);
    }
  }
  const st = document.createElement('style');
  st.textContent = '@keyframes fall{to{transform:translateY(108vh) rotate(760deg);opacity:0}}';
  document.head.appendChild(st);

  window.addEventListener('load', () => {
    hydrate();
    countdown();
    reveal();
    setupRsvp();
    setupGift();
    initSparkles();
    $('#saveDate').addEventListener('click', saveDate);
    $('#openInvite').addEventListener('click', openInvite);
    setTimeout(()=>$('#loader').classList.add('hidden'), 650);
  });
  window.addEventListener('resize', resize);
})();
