/* Wizualizacja - Nad Jeziorem u Bodziów, Zbiczno (próbka). Ceny, sezon i zajęte terminy przykładowe, formularze niczego nie wysyłają. */
const B = document.body.dataset.base || '';
const PAGE = document.body.dataset.page || '';
const $ = id => document.getElementById(id);
const IMG = name => `${B}img/${name}.jpg`;

/* Zielony domek (opis z profilu obiektu). Liczba miejsc i cena przykładowe - do potwierdzenia z właścicielami. */
const CABINS = [
  {id:'a', name:'Zielony domek', tab:'Zielony domek', sub:'drewniany domek z werandą, przy jeziorach Sosno i Łąki', max:5, price:300, img:'domek-nad-jeziorem-zbiczno',
   feat:['Weranda z widokiem na ogród','Kuchnia i jadalnia','Ognisko i kociołek przy domku']},
];

/* Zajęte noce - przykładowe [przyjazd, wyjazd) */
const BUSY = {
  a:[['2027-04-30','2027-05-03'],['2027-05-27','2027-05-30'],['2027-06-18','2027-06-27'],['2027-07-03','2027-07-10'],['2027-07-24','2027-08-07'],['2027-08-14','2027-08-21'],['2027-09-10','2027-09-12'],['2027-10-08','2027-10-10']],
};
const SEASON_FROM = new Date(2027,3,1), SEASON_TO = new Date(2027,9,31); // sezon przykładowy: 1 kwietnia - 31 października 2027
const MIN_M = 2027*12+3, MAX_M = 2027*12+8; // lewy miesiąc kalendarza: kwiecień - wrzesień 2027
const MONTHS = ['styczeń','luty','marzec','kwiecień','maj','czerwiec','lipiec','sierpień','wrzesień','październik','listopad','grudzień'];
const MONTHS_GEN = ['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'];

const d0 = s => { const [y,m,d] = String(s).split('-').map(Number); return new Date(y,m-1,d); };
const key = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addDays = (d,n) => new Date(d.getFullYear(), d.getMonth(), d.getDate()+n);
const nightsBetween = (a,b) => Math.round((b-a)/864e5);
const fmt = d => `${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}`;
const zl = n => n.toLocaleString('pl-PL') + ' zł';
const nTxt = n => n === 1 ? 'noc' : ([2,3,4].includes(n % 10) && ![12,13,14].includes(n % 100) ? 'noce' : 'nocy');
const osTxt = g => g === 1 ? 'osoba' : (g < 5 ? 'osoby' : 'osób');
const valid = d => d instanceof Date && !isNaN(d);

/* Cennik przykładowy: piątek i sobota +50 zł, lipiec-sierpień +60 zł, majówka i Boże Ciało = cena + 100 zł */
const isHoliday = d => { const m = d.getMonth(), x = d.getDate(); return (m===3 && x===30) || (m===4 && x<=2) || (m===4 && x>=27 && x<=29); };
const nightPrice = (cab, d) => {
  const base = CABINS.find(c => c.id===cab).price;
  if(isHoliday(d)) return base + 100;
  return base + ([5,6].includes(d.getDay()) ? 50 : 0) + ([6,7].includes(d.getMonth()) ? 60 : 0);
};
const stayPrice = (cab, a, b) => { let s = 0; for(let d = new Date(a); d < b; d = addDays(d,1)) s += nightPrice(cab,d); return s; };

const isBusyNight = (cab, d) => BUSY[cab].some(([a,b]) => d >= d0(a) && d < d0(b));
const inSeason = d => d >= SEASON_FROM && d <= SEASON_TO;
function rangeFree(cab, a, b){
  for(let d = new Date(a); d < b; d = addDays(d,1)){ if(!inSeason(d) || isBusyNight(cab,d)) return false; }
  return true;
}
/* najbliższy wolny termin tej samej długości (dla wyników wyszukiwania) */
function nearestFree(cab, a, n){
  for(let s = 1; s < 60; s++){
    for(const dir of [1,-1]){
      const x = addDays(a, dir*s), y = addDays(x, n);
      if(rangeFree(cab, x, y)) return [x, y];
    }
  }
  return null;
}

let cabin = 'a', viewM = 2027*12+4, selIn = null, selOut = null;

/* ===== wyniki wyszukiwania ===== */
function renderResults(a, b, g){
  const box = $('results'); if(!box) return;
  const n = nightsBetween(a,b);
  $('resultsHead').textContent = `${fmt(a)} - ${fmt(b)} · ${n} ${nTxt(n)} · ${g} ${osTxt(g)}`;
  box.innerHTML = CABINS.map(c => {
    const fits = g <= c.max, free = rangeFree(c.id,a,b), ok = fits && free, tot = ok ? stayPrice(c.id,a,b) : 0;
    const alt = !ok && fits ? nearestFree(c.id, a, n) : null;
    const side = ok
      ? `<span class="avail free">Wolny w tym terminie</span><div class="total">${zl(tot)}</div><small>za ${n} ${nTxt(n)}, średnio ${zl(Math.round(tot/n))} / noc</small><button class="btn btn-sun" type="button" data-pick="${c.id}">Wybierz i zarezerwuj</button>`
      : `<span class="avail taken">${fits ? 'Zajęty w tym terminie' : `Za mało miejsc (do ${c.max} os.)`}</span>${alt ? `<span class="alt-days">Najbliżej wolne: ${fmt(alt[0])} - ${fmt(alt[1])}</span><button class="btn btn-sun" type="button" data-alt="${key(alt[0])}|${key(alt[1])}">Pokaż ten termin</button>` : ''}<button class="btn btn-line" type="button" data-cal="${c.id}">Pokaż wolne dni</button>`;
    return `<article class="result ${ok ? '' : 'taken'}">
      <img src="${IMG(c.img)}" alt="${c.name} nad jeziorem w Zbicznie" loading="lazy" width="520" height="390">
      <div class="r-body"><span class="tag">do ${c.max} ${osTxt(c.max)}</span><h3>${c.name}</h3><div class="muted">${c.sub}</div><ul>${c.feat.map(f => `<li>${f}</li>`).join('')}</ul></div>
      <div class="r-side">${side}</div></article>`;
  }).join('');
  box.querySelectorAll('[data-pick]').forEach(btn => btn.onclick = () => {
    cabin = btn.dataset.pick; selIn = a; selOut = b; showMonth(a); renderCal(); $('kalendarz').scrollIntoView({behavior:'smooth'});
  });
  box.querySelectorAll('[data-alt]').forEach(btn => btn.onclick = () => {
    const [x,y] = btn.dataset.alt.split('|').map(d0);
    $('sIn').value = key(x); $('sOut').value = key(y);
    history.replaceState(null, '', `?in=${key(x)}&out=${key(y)}&g=${g}`);
    renderResults(x,y,g); selIn = x; selOut = y; showMonth(x); renderCal();
  });
  box.querySelectorAll('[data-cal]').forEach(btn => btn.onclick = () => {
    cabin = btn.dataset.cal; selIn = null; selOut = null; renderCal(); $('kalendarz').scrollIntoView({behavior:'smooth'});
  });
}
function showMonth(d){ viewM = Math.min(Math.max(d.getFullYear()*12 + d.getMonth(), MIN_M), MAX_M); }

/* ===== kalendarz ===== */
function monthHTML(idx){
  const y = Math.floor(idx/12), m = idx%12;
  const first = new Date(y,m,1), days = new Date(y,m+1,0).getDate(), offset = (first.getDay()+6)%7;
  const base = CABINS.find(c => c.id===cabin).price;
  let h = `<div class="month"><h4>${MONTHS[m]} ${y}</h4><div class="grid">`;
  ['pn','wt','śr','cz','pt','so','nd'].forEach(x => h += `<div class="dow">${x}</div>`);
  for(let i=0;i<offset;i++) h += `<div class="day empty"></div>`;
  for(let d=1; d<=days; d++){
    const dt = new Date(y,m,d);
    let cls = 'day', dis = false, lab = '';
    const canBeCheckout = (selIn && !selOut && dt > selIn && rangeFree(cabin, selIn, dt)) || (selOut && key(dt)===key(selOut));
    if(!inSeason(dt)){ cls += ' off'; dis = !canBeCheckout; }
    else if(isBusyNight(cabin,dt) && !canBeCheckout){ cls += ' busy'; dis = true; }
    else { const p = nightPrice(cabin,dt); lab = `<small>${p}</small>`; if(p > base) cls += ' hot'; }
    if(selIn && key(dt)===key(selIn)) cls += ' start';
    if(selOut && key(dt)===key(selOut)) cls += ' end';
    if(selIn && selOut && dt > selIn && dt < selOut) cls += ' in-range';
    h += `<button type="button" class="${cls}" ${dis?'disabled':''} data-d="${key(dt)}" aria-label="${fmt(dt)}">${d}${lab}</button>`;
  }
  return h + `</div></div>`;
}
function renderCal(){
  if(!$('months')) return;
  $('months').innerHTML = monthHTML(viewM) + monthHTML(viewM+1);
  $('prev').disabled = viewM <= MIN_M;
  $('next').disabled = viewM >= MAX_M;
  document.querySelectorAll('#months .day[data-d]').forEach(b => b.addEventListener('click', () => clickDay(d0(b.dataset.d))));
  renderSummary();
}
function clickDay(d){
  if(!selIn || selOut || d <= selIn){ if(inSeason(d) && !isBusyNight(cabin,d)){ selIn = d; selOut = null; } }
  else if(rangeFree(cabin, selIn, d)){ selOut = d; }
  else if(inSeason(d) && !isBusyNight(cabin,d)){ selIn = d; selOut = null; }
  renderCal();
}
function renderSummary(){
  const c = CABINS.find(x => x.id===cabin);
  $('sumCabin').textContent = `${c.name} (do ${c.max} os.)`;
  $('sumIn').textContent = selIn ? fmt(selIn) : 'kliknij dzień w kalendarzu';
  $('sumOut').textContent = selOut ? fmt(selOut) : (selIn ? 'kliknij dzień wyjazdu' : '-');
  const n = selIn && selOut ? nightsBetween(selIn, selOut) : 0;
  $('sumNights').textContent = n ? `${n} ${nTxt(n)}` : '-';
  $('sumTotal').textContent = n ? zl(stayPrice(cabin, selIn, selOut)) : '-';
  $('bookBtn').disabled = !n;
}
function wireCal(){
  $('prev').onclick = () => { viewM--; renderCal(); };
  $('next').onclick = () => { viewM++; renderCal(); };
}

/* wyszukiwarka na stronie głównej - przenosi do Wolnych terminów z parametrami (zwykły formularz GET) */

/* kalendarz na stronie głównej */
if($('months') && !$('results')){ renderCal(); wireCal(); }

if(PAGE === 'rezerwacja'){
  const P = new URLSearchParams(location.search);
  const DEF_IN = '2027-07-12', DEF_OUT = '2027-07-17';
  let a = d0(P.get('in') || DEF_IN), b = d0(P.get('out') || DEF_OUT), g = +(P.get('g') || 4);
  if(!valid(a) || !valid(b) || !(b > a) || !inSeason(a) || !inSeason(addDays(b,-1))){ a = d0(DEF_IN); b = d0(DEF_OUT); }
  if(!(g >= 1 && g <= 6)) g = 4;
  $('sIn').value = key(a); $('sOut').value = key(b); $('sGuests').value = String(g);
  renderResults(a,b,g);
  if(rangeFree(cabin,a,b) && g <= CABINS[0].max){ selIn = a; selOut = b; }
  showMonth(a); renderCal(); wireCal();
  $('searchForm').addEventListener('submit', e => {
    e.preventDefault();
    const na = d0($('sIn').value), nb = d0($('sOut').value), ng = +$('sGuests').value;
    if(!valid(na) || !valid(nb) || !(nb > na)){ alert('Data wyjazdu musi być po dacie przyjazdu.'); return; }
    if(!inSeason(na) || !inSeason(addDays(nb,-1))){ alert('W próbce kalendarz obejmuje sezon od 1 kwietnia do 31 października 2027.'); return; }
    history.replaceState(null, '', `?in=${key(na)}&out=${key(nb)}&g=${ng}`);
    renderResults(na,nb,ng);
    if(rangeFree(cabin,na,nb) && ng <= CABINS[0].max){ selIn = na; selOut = nb; } else { selIn = null; selOut = null; }
    showMonth(na); renderCal();
    $('resultsHead').scrollIntoView({behavior:'smooth'});
  });
}

/* okno rezerwacji (strona główna i Wolne terminy) */
if($('modal')){
  const modal = $('modal');
  $('bookBtn').onclick = () => {
    const c = CABINS.find(x => x.id===cabin), n = nightsBetween(selIn,selOut);
    $('mSummary').innerHTML = `<b>${c.name}</b> (do ${c.max} os.)<br>${fmt(selIn)} - ${fmt(selOut)} · ${n} ${nTxt(n)}<br>Razem: <b>${zl(stayPrice(cabin,selIn,selOut))}</b>`;
    $('mForm').style.display = ''; $('mOk').style.display = 'none';
    modal.classList.add('on');
  };
  $('mClose').onclick = () => modal.classList.remove('on');
  modal.addEventListener('click', e => { if(e.target === modal) modal.classList.remove('on'); });
  document.addEventListener('keydown', e => { if(e.key === 'Escape') modal.classList.remove('on'); });
  $('bookForm').addEventListener('submit', e => {
    e.preventDefault(); // wizualizacja - nic nie jest wysyłane
    $('mForm').style.display = 'none'; $('mOk').style.display = 'block';
  });
}

/* ===== galeria z filtrami i powiększeniem ===== */
const gal = $('gallery');
if(gal){
  const items = [...gal.querySelectorAll('button')];
  const visible = () => items.filter(b => !b.classList.contains('hide'));
  const lb = $('lb'), lbImg = $('lbImg'); let lbI = 0;
  const show = i => { const v = visible(); lbI = (i + v.length) % v.length; const im = v[lbI].querySelector('img'); lbImg.src = im.src; lbImg.alt = im.alt; lb.classList.add('on'); };
  items.forEach(b => b.onclick = () => show(visible().indexOf(b)));
  $('lbPrev').onclick = () => show(lbI-1);
  $('lbNext').onclick = () => show(lbI+1);
  $('lbClose').onclick = () => lb.classList.remove('on');
  lb.addEventListener('click', e => { if(e.target === lb) lb.classList.remove('on'); });
  document.addEventListener('keydown', e => {
    if(!lb.classList.contains('on')) return;
    if(e.key === 'Escape') lb.classList.remove('on');
    if(e.key === 'ArrowRight') show(lbI+1);
    if(e.key === 'ArrowLeft') show(lbI-1);
  });
  document.querySelectorAll('.filters button').forEach(f => f.onclick = () => {
    document.querySelectorAll('.filters button').forEach(x => x.classList.toggle('on', x === f));
    items.forEach(b => b.classList.toggle('hide', f.dataset.f !== 'all' && b.dataset.cat !== f.dataset.f));
  });
}

/* ===== formularze zapytań - w próbce nic nie wysyłają ===== */
document.querySelectorAll('form.ask-form').forEach(f => f.addEventListener('submit', e => {
  e.preventDefault();
  f.style.display = 'none';
  const ok = f.nextElementSibling; if(ok) ok.style.display = 'block';
}));
