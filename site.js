/* site.js — listings render + detail panel + enquiry form, extracted
   from the approved Dwarka sample and driven by window.SITE_CONFIG
   (areas, photos, listings, wa/tel). Patches vs the sample: config-
   driven data, landline sites dial instead of WhatsApp, guards for
   absent listings grid / enquiry form / float-wa on no-phone sites,
   panel gains an 'Open full listing page' link. */

(function(){
'use strict';

var CFG=window.SITE_CONFIG||{};
var WA_NUMBER=CFG.wa||null;
var TEL_NUMBER=CFG.tel||null;
var PHONE_SVG='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>';
function waLink(text){ if(WA_NUMBER) return 'https://wa.me/'+WA_NUMBER+'?text='+encodeURIComponent(text); if(TEL_NUMBER) return 'tel:'+TEL_NUMBER; return '#'; }

/* ---------- areas served (29) ---------- */
var areas=CFG.areas||[];
var chipsEl=document.getElementById('areaChips');
areas.forEach(function(a){
  var li=document.createElement('li');
  li.textContent=a;
  chipsEl.appendChild(li);
});

/* ---------- listings data ---------- */
var PHOTOS=CFG.photos||{};
var LISTINGS=CFG.listings||[];

var WA_SVG='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm-9 9H7V9h4v2zm6 0h-4V9h4v2zm0-4H7V5h10v2z"/></svg>';
var ENQ_SVG=WA_NUMBER?WA_SVG:PHONE_SVG;
var ENQ_LABEL=WA_NUMBER?'Enquire on WhatsApp':'Call to enquire';

function badgeClass(status){ return status==='For Sale'?'badge-sale':'badge-rent'; }

/* ---------- render listing cards ---------- */
var grid=document.getElementById('listingsGrid');
if(grid) LISTINGS.forEach(function(listing,idx){
  var card=document.createElement('article');
  card.className='listing-card';
  card.setAttribute('data-listing',String(idx));

  var photoBtn=document.createElement('button');
  photoBtn.type='button';
  photoBtn.className='listing-photo';
  photoBtn.setAttribute('aria-label','View details: '+listing.title+' (Demo)');
  photoBtn.innerHTML=
    '<img src="'+PHOTOS[listing.photos[0]]+'" alt="'+listing.title+' — demo photo" loading="lazy" />'+
    '<span class="badge badge-demo">Demo</span>'+
    '<span class="badge '+badgeClass(listing.status)+'">'+listing.status+'</span>';

  var body=document.createElement('div');
  body.className='listing-body';
  body.innerHTML=
    '<span class="listing-type">'+listing.type+' &middot; '+listing.area+'</span>'+
    '<h3 class="listing-title">'+listing.title+'</h3>'+
    '<span class="listing-specs">'+listing.specs.join(' &middot; ')+'</span>'+
    '<span class="listing-price">Price on request</span>';

  var actions=document.createElement('div');
  actions.className='listing-actions';

  var enquire=document.createElement('a');
  enquire.className='btn-enquire';
  enquire.href=waLink(listing.wa);
  enquire.target='_blank';
  enquire.rel='noopener';
  enquire.innerHTML=ENQ_SVG+ENQ_LABEL;
  enquire.setAttribute('aria-label',ENQ_LABEL+' \u2014 '+listing.title);

  var details=document.createElement('button');
  details.type='button';
  details.className='btn-details';
  details.textContent='Details';
  details.setAttribute('aria-label','View details: '+listing.title);

  actions.appendChild(enquire);
  actions.appendChild(details);
  body.appendChild(actions);
  card.appendChild(photoBtn);
  card.appendChild(body);
  grid.appendChild(card);

  function open(){ openPanel(idx,card); }
  photoBtn.addEventListener('click',open);
  details.addEventListener('click',open);
  card.addEventListener('click',function(e){
    if(e.target.closest('a')||e.target.closest('button')) return;
    open();
  });
});

/* ---------- detail panel ---------- */
var backdrop=document.getElementById('panelBackdrop');
var panel=document.getElementById('panel');
var panelClose=document.getElementById('panelClose');
var galleryMain=document.getElementById('galleryMain');
var galleryImg=document.getElementById('galleryImg');
var galleryDots=document.getElementById('galleryDots');
var galleryThumbs=document.getElementById('galleryThumbs');
var panelBadges=document.getElementById('panelBadges');
var panelTitle=document.getElementById('panelTitle');
var panelArea=document.getElementById('panelArea');
var panelSpecs=document.getElementById('panelSpecs');
var panelAbout=document.getElementById('panelAbout');
var panelAmenities=document.getElementById('panelAmenities');
var panelCta=document.getElementById('panelCta');
var panelSwitch=document.getElementById('panelSwitch');
var floatWa=document.getElementById('floatWa');

var currentListing=0, currentPhoto=0, lastTrigger=null;

LISTINGS.forEach(function(listing,idx){
  var chip=document.createElement('button');
  chip.type='button';
  chip.className='switch-chip';
  chip.textContent=listing.short;
  chip.setAttribute('data-switch',String(idx));
  chip.addEventListener('click',function(){ showListing(idx); panel.scrollTop=0; });
  panelSwitch.appendChild(chip);
});

function showPhoto(p){
  var listing=LISTINGS[currentListing];
  var count=listing.photos.length;
  currentPhoto=((p%count)+count)%count;
  galleryImg.src=PHOTOS[listing.photos[currentPhoto]];
  galleryImg.alt=listing.title+' — demo photo '+(currentPhoto+1)+' of '+count;
  Array.prototype.forEach.call(galleryDots.children,function(dot,i){
    dot.setAttribute('aria-current',i===currentPhoto?'true':'false');
  });
  Array.prototype.forEach.call(galleryThumbs.children,function(thumb,i){
    thumb.setAttribute('aria-current',i===currentPhoto?'true':'false');
  });
}

function showListing(idx){
  currentListing=idx;
  var listing=LISTINGS[idx];

  panelBadges.innerHTML=
    '<span class="badge badge-demo">Demo</span>'+
    '<span class="badge '+badgeClass(listing.status)+'">'+listing.status+'</span>';
  panelTitle.textContent=listing.title;
  panelArea.textContent=listing.type+' \u00B7 '+listing.area;
  panelSpecs.innerHTML=listing.specs.map(function(s){ return '<li>'+s+'</li>'; }).join('');
  panelAbout.textContent=listing.about;
  panelAmenities.innerHTML=listing.amenities.map(function(a){ return '<li>'+a+'</li>'; }).join('');
  panelCta.href=waLink(listing.wa);
  panelCta.innerHTML=ENQ_SVG+ENQ_LABEL;
  var panelFull=document.getElementById('panelFull'); if(panelFull) panelFull.href='listings/'+listing.slug+'.html';
  panelCta.setAttribute('aria-label',ENQ_LABEL+' \u2014 '+listing.title);

  galleryDots.innerHTML='';
  galleryThumbs.innerHTML='';
  listing.photos.forEach(function(key,i){
    var dot=document.createElement('button');
    dot.type='button';
    dot.setAttribute('aria-label','Show photo '+(i+1));
    dot.innerHTML='<span class="dot" aria-hidden="true"></span>';
    dot.addEventListener('click',function(){ showPhoto(i); });
    galleryDots.appendChild(dot);

    var thumb=document.createElement('button');
    thumb.type='button';
    thumb.setAttribute('aria-label','Show photo '+(i+1)+' of '+listing.title);
    thumb.innerHTML='<img src="'+PHOTOS[key]+'" alt="" loading="lazy" />';
    thumb.addEventListener('click',function(){ showPhoto(i); });
    galleryThumbs.appendChild(thumb);
  });

  Array.prototype.forEach.call(panelSwitch.querySelectorAll('.switch-chip'),function(chip){
    chip.setAttribute('aria-current',chip.getAttribute('data-switch')===String(idx)?'true':'false');
  });

  showPhoto(0);
}

function openPanel(idx,trigger){
  lastTrigger=trigger||null;
  showListing(idx);
  backdrop.classList.add('open');
  document.body.classList.add('panel-open');
  if(floatWa) floatWa.classList.remove('show');
  panel.scrollTop=0;
  panelClose.focus();
}
function closePanel(){
  backdrop.classList.remove('open');
  document.body.classList.remove('panel-open');
  if(lastTrigger){
    var btn=lastTrigger.querySelector('.listing-photo');
    if(btn) btn.focus();
  }
  window.dispatchEvent(new Event('scroll'));
}

panelClose.addEventListener('click',closePanel);
backdrop.addEventListener('click',function(e){
  if(e.target===backdrop) closePanel();
});
document.getElementById('galleryPrev').addEventListener('click',function(){ showPhoto(currentPhoto-1); });
document.getElementById('galleryNext').addEventListener('click',function(){ showPhoto(currentPhoto+1); });

/* touch swipe on the gallery */
var touchStartX=null,touchStartY=null;
galleryMain.addEventListener('touchstart',function(e){
  touchStartX=e.changedTouches[0].clientX;
  touchStartY=e.changedTouches[0].clientY;
},{passive:true});
galleryMain.addEventListener('touchend',function(e){
  if(touchStartX===null) return;
  var dx=e.changedTouches[0].clientX-touchStartX;
  var dy=e.changedTouches[0].clientY-touchStartY;
  if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)){
    showPhoto(currentPhoto+(dx<0?1:-1));
  }
  touchStartX=null; touchStartY=null;
},{passive:true});

document.addEventListener('keydown',function(e){
  if(!backdrop.classList.contains('open')) return;
  if(e.key==='Escape') closePanel();
  else if(e.key==='ArrowLeft') showPhoto(currentPhoto-1);
  else if(e.key==='ArrowRight') showPhoto(currentPhoto+1);
});

/* ---------- enquiry form ---------- */
var interest='Buying a home';
var pills=document.querySelectorAll('#interestPills .pill');
Array.prototype.forEach.call(pills,function(pill){
  pill.addEventListener('click',function(){
    interest=pill.getAttribute('data-interest');
    Array.prototype.forEach.call(pills,function(p){
      p.setAttribute('aria-pressed',p===pill?'true':'false');
    });
  });
});

var _ef=document.getElementById('enquiryForm');
if(_ef) _ef.addEventListener('submit',function(e){
  e.preventDefault();
  var name=document.getElementById('fName').value.trim();
  var phone=document.getElementById('fPhone').value.trim();
  var message=document.getElementById('fMessage').value.trim();
  var lines=['Hello '+(CFG.name||'')+', I am interested in: '+interest+'.'];
  if(name) lines.push('Name: '+name);
  if(phone) lines.push('Phone: '+phone);
  if(message) lines.push('Message: '+message);
  if(WA_NUMBER){ window.open(waLink(lines.join('\n')),'_blank','noopener'); }
  else if(TEL_NUMBER){ location.href='tel:'+TEL_NUMBER; }
});
})();
