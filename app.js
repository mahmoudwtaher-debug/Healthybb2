const STORAGE_KEY = 'croissance_registre_v2';
const $ = (id) => document.getElementById(id);
const uid = () => (crypto?.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2));

let state = loadState();
let currentPage = 'home';
let growthTab = 'weight';
let selectedChildId = state.children[0]?.id || null;

function seedState(){
  const talya = uid(), wasfi = uid();
  return {
    lastBackup: null,
    children: [
      { id: talya, name: 'Talya', birth: '2023-02-05', sex: 'Fille', blood: 'O+', allergies: 'Aucune connue', doctor: '', emergency: '', photo: '👧', notes: '' },
      { id: wasfi, name: 'Wasfi', birth: '2024-12-29', sex: 'Garçon', blood: '', allergies: 'Aucune connue', doctor: '', emergency: '', photo: '👶', notes: '' }
    ],
    measures: [
      {id:uid(), childId:talya, date:'2024-12-20', weight:14.2, height:96, head:48, note:''},
      {id:uid(), childId:talya, date:'2025-08-20', weight:15, height:99, head:48.5, note:''},
      {id:uid(), childId:talya, date:'2026-04-20', weight:16, height:102, head:49, note:'Bonne forme générale.'},
      {id:uid(), childId:wasfi, date:'2026-02-20', weight:11.8, height:82, head:47, note:''},
      {id:uid(), childId:wasfi, date:'2026-03-20', weight:12.4, height:83, head:47.5, note:''},
      {id:uid(), childId:wasfi, date:'2026-04-20', weight:13, height:84, head:48, note:''}
    ],
    health: [],
    journal: [],
    documents: [],
    reminders: [
      {id:uid(), childId:talya, title:'Vaccin ROR', date:'2026-05-12', time:'08:00', type:'vaccin'},
      {id:uid(), childId:wasfi, title:'Contrôle pédiatrique', date:'2026-06-05', time:'09:00', type:'consultation'}
    ]
  };
}

function loadState(){
  try{
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if(saved?.children?.length) return saved;
  }catch(e){}
  return seedState();
}
function persist({silent=false} = {}){
  state.lastBackup = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render();
  if(!silent) toast('Sauvegarde automatique effectuée');
}
function toast(msg){
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(window.__toast); window.__toast = setTimeout(()=>t.classList.remove('show'), 1800);
}
function fmt(date, opts){ return date ? new Date(date).toLocaleDateString('fr-FR', opts) : '-'; }
function isoToday(){ return new Date().toISOString().slice(0,10); }
function child(){ return state.children.find(c=>c.id===selectedChildId) || state.children[0]; }
function childName(id){ return state.children.find(c=>c.id===id)?.name || 'Enfant'; }
function ageText(birth){
  const b = new Date(birth), n = new Date(); let months = (n.getFullYear()-b.getFullYear())*12 + n.getMonth()-b.getMonth();
  if(n.getDate()<b.getDate()) months--; months = Math.max(0, months);
  const y = Math.floor(months/12), m = months%12;
  return y ? `${y} an${y>1?'s':''} ${m} mois` : `${m} mois`;
}
function setPage(page){ currentPage=page; document.querySelectorAll('.tabbar button').forEach(b=>b.classList.toggle('active', b.dataset.page===page)); render(); }
function setTitle(t){ $('pageTitle').textContent=t; }
function latestMeasure(childId){ return state.measures.filter(m=>m.childId===childId).sort((a,b)=>new Date(b.date)-new Date(a.date))[0]; }
function upcoming(childId){ return state.reminders.filter(r=>!childId || r.childId===childId).sort((a,b)=>new Date(a.date)-new Date(b.date)); }
function selector(){ return `<select id="childSelect" onchange="selectedChildId=this.value;render()">${state.children.map(c=>`<option value="${c.id}" ${c.id===child().id?'selected':''}>${c.name}</option>`).join('')}</select>`; }
function childHeader(){ const c=child(); return `<section class="card hero"><div class="row between"><div class="row"><div class="avatar">${c.photo||'👶'}</div><div><h2>${c.name}</h2><div class="muted">${ageText(c.birth)}</div></div></div><span class="pill ok">Actif</span></div>${selector()}</section>`; }

function render(){
  if(!selectedChildId && state.children[0]) selectedChildId = state.children[0].id;
  const pages = {home,growth,health,journal,docs,settings};
  $('app').innerHTML = pages[currentPage]();
}

function home(){
  setTitle('Bonjour 👋');
  return `<section class="card hero"><div class="row between"><div><h2>Résumé famille</h2><div class="muted">Dernière sauvegarde : <b>${state.lastBackup ? new Date(state.lastBackup).toLocaleString('fr-FR') : 'pas encore'}</b></div></div><span class="pill">Cloud local</span></div></section>
  <div class="desktop-grid">${state.children.map(c=>{const m=latestMeasure(c.id)||{}; const next=upcoming(c.id)[0]; return `<section class="card" onclick="selectedChildId='${c.id}';setPage('growth')"><div class="row between"><div class="row"><div class="avatar">${c.photo||'👶'}</div><div><h2>${c.name}</h2><div class="muted">${ageText(c.birth)}</div></div></div><span class="chev">›</span></div><div class="grid"><div class="metric good"><span>Taille</span><b>${m.height||'-'} cm</b></div><div class="metric blue"><span>Poids</span><b>${m.weight||'-'} kg</b></div></div><div class="list-item"><div><b>${next ? next.title : 'Aucun rappel'}</b><br><small class="muted">${next ? fmt(next.date) : 'Tout est à jour'}</small></div><span class="pill ${next?'warn':'ok'}">${next?'À venir':'OK'}</span></div></section>`}).join('')}</div>
  <h3>Actions rapides</h3><div class="quick"><button onclick="setPage('growth')"><strong>📏</strong>Mesure</button><button onclick="setPage('health')"><strong>💉</strong>Vaccin</button><button onclick="setPage('journal')"><strong>🌡️</strong>Journal</button><button onclick="setPage('docs')"><strong>📄</strong>Doc</button></div>
  <section class="card"><h3>Rappels importants</h3>${upcoming().slice(0,5).map(r=>`<div class="list-item"><div class="row"><div class="list-icon">${iconFor(r.type)}</div><div><b>${r.title}</b><br><small class="muted">${childName(r.childId)} · ${fmt(r.date)} ${r.time||''}</small></div></div><span class="chev">›</span></div>`).join('') || `<div class="empty">Aucun rappel enregistré.</div>`}</section>
  <section class="security"><div class="card"><b>🔒 Données sécurisées</b><br><small class="muted">Stockage local sur l’iPhone</small></div><div class="card"><b>⇩ Export facile</b><br><small class="muted">JSON sauvegardable</small></div></section>`;
}

function growth(){
  setTitle('Croissance'); const c=child(); const rows=state.measures.filter(m=>m.childId===c.id).sort((a,b)=>new Date(a.date)-new Date(b.date));
  const key = growthTab === 'height' ? 'height' : growthTab === 'head' ? 'head' : 'weight'; const unit = key==='weight'?'kg':'cm';
  const latest = latestMeasure(c.id)||{};
  return `${childHeader()}<section class="card"><div class="tabs"><button class="${growthTab==='weight'?'active':''}" onclick="growthTab='weight';render()">Poids</button><button class="${growthTab==='height'?'active':''}" onclick="growthTab='height';render()">Taille</button><button class="${growthTab==='head'?'active':''}" onclick="growthTab='head';render()">Crâne</button></div><div class="grid"><div class="metric blue"><span>Dernier ${key==='weight'?'poids':key==='height'?'taille':'périmètre'}</span><b>${latest[key]||'-'} ${unit}</b></div><div class="metric good"><span>Statut</span><b>${rows.length>=2?'Suivi actif':'À compléter'}</b></div></div><div class="chart">${chart(rows, key, unit)}</div><div class="pill ok" style="margin-top:12px">Percentile : à connecter OMS</div></section>
  <section class="card"><h3>Ajouter une mesure</h3><div class="two-col"><div><label>Date</label><input id="mDate" type="date" value="${isoToday()}"></div><div><label>Poids kg</label><input id="mWeight" type="number" step="0.1" inputmode="decimal"></div><div><label>Taille cm</label><input id="mHeight" type="number" step="0.1" inputmode="decimal"></div><div><label>Périmètre crânien cm</label><input id="mHead" type="number" step="0.1" inputmode="decimal"></div></div><label>Note</label><textarea id="mNote" placeholder="Ex: bonne forme générale"></textarea><button class="btn" onclick="addMeasure()">+ Ajouter la mesure</button></section>
  <section class="card"><h3>Historique</h3><table class="table"><thead><tr><th>Date</th><th>Poids</th><th>Taille</th><th>Crâne</th></tr></thead><tbody>${rows.slice().reverse().map(m=>`<tr><td>${fmt(m.date)}</td><td>${m.weight||'-'}</td><td>${m.height||'-'}</td><td>${m.head||'-'}</td></tr>`).join('')}</tbody></table></section>`;
}
function chart(rows, key, unit){
  const data = rows.map((m,i)=>({i, date:m.date, v:Number(m[key])})).filter(d=>Number.isFinite(d.v) && d.v>0);
  if(data.length < 2) return `<div class="empty">Ajoute au moins deux mesures pour afficher une courbe.</div>`;
  const min = Math.min(...data.map(d=>d.v)), max = Math.max(...data.map(d=>d.v)), range = max-min || 1;
  const pts = data.map((d,i)=>`${28 + i*(302/(data.length-1))},${178 - ((d.v-min)/range)*128}`).join(' ');
  return `<svg viewBox="0 0 360 210" role="img"><g stroke="#e5edf8" stroke-width="1">${[35,70,105,140,175].map(y=>`<line x1="18" y1="${y}" x2="342" y2="${y}"/>`).join('')}</g><path d="M28 178 C 90 155, 120 110, 170 100 S 260 62, 330 45" fill="none" stroke="#bcd5ff" stroke-width="3" stroke-dasharray="6 6"/><polyline points="${pts}" fill="none" stroke="#3478f6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${pts.split(' ').map(p=>{const [x,y]=p.split(',');return `<circle cx="${x}" cy="${y}" r="6" fill="#3478f6" stroke="white" stroke-width="3"/>`}).join('')}<text x="20" y="24" fill="#6f7c95" font-size="12">${max} ${unit}</text><text x="20" y="202" fill="#6f7c95" font-size="12">${min} ${unit}</text></svg>`;
}
function addMeasure(){
  state.measures.push({id:uid(), childId:child().id, date:$('mDate').value || isoToday(), weight:Number($('mWeight').value)||'', height:Number($('mHeight').value)||'', head:Number($('mHead').value)||'', note:$('mNote').value.trim()}); persist();
}

function iconFor(type){ return ({vaccin:'💉',consultation:'🩺',medicament:'💊',maladie:'🤒',analyse:'🧪',document:'📄',rappel:'⏰'})[type] || '✚'; }
function health(){
  setTitle('Santé'); const c=child(); const records=state.health.filter(h=>h.childId===c.id).sort((a,b)=>new Date(b.date)-new Date(a.date));
  const cats=[['vaccin','Vaccins'],['consultation','Consultations'],['medicament','Médicaments'],['maladie','Maladies'],['analyse','Analyses'],['document','Documents']];
  return `${childHeader()}<div class="three-col">${cats.map(([type,label])=>`<div class="list-item"><div class="row"><div class="list-icon">${iconFor(type)}</div><div><b>${label}</b><br><small class="muted">${records.filter(r=>r.type===type).length} entrée(s)</small></div></div></div>`).join('')}</div>
  <section class="card"><h3>Ajouter une entrée santé</h3><div class="two-col"><div><label>Type</label><select id="hType">${cats.map(([t,l])=>`<option value="${t}">${l}</option>`).join('')}</select></div><div><label>Date</label><input id="hDate" type="date" value="${isoToday()}"></div></div><label>Titre</label><input id="hTitle" placeholder="Ex: vaccin ROR, consultation pédiatre"><label>Détail / traitement</label><textarea id="hNote" placeholder="Diagnostic, dosage, médecin, remarque"></textarea><button class="btn green" onclick="addHealth()">+ Ajouter au registre</button></section>
  <section class="card"><h3>Historique santé</h3>${records.map(r=>`<div class="list-item"><div class="row"><div class="list-icon">${iconFor(r.type)}</div><div><b>${r.title}</b><br><small class="muted">${fmt(r.date)} · ${r.type}</small><div class="small">${r.note||''}</div></div></div></div>`).join('') || `<div class="empty">Aucune entrée santé.</div>`}</section>
  <section class="card"><h3>Créer un rappel</h3><div class="two-col"><div><label>Titre</label><input id="rTitle" placeholder="Vaccin, contrôle..."></div><div><label>Date</label><input id="rDate" type="date" value="${isoToday()}"></div></div><label>Heure</label><input id="rTime" type="time"><button class="btn orange" onclick="addReminder()">+ Ajouter rappel</button></section>`;
}
function addHealth(){ state.health.push({id:uid(), childId:child().id, type:$('hType').value, date:$('hDate').value || isoToday(), title:$('hTitle').value.trim() || 'Entrée santé', note:$('hNote').value.trim()}); persist(); }
function addReminder(){ state.reminders.push({id:uid(), childId:child().id, title:$('rTitle').value.trim() || 'Rappel santé', date:$('rDate').value || isoToday(), time:$('rTime')?.value || '', type:'rappel'}); persist(); }

function journal(){
  setTitle('Journal'); const entries=state.journal.filter(j=>j.childId===child().id).sort((a,b)=>new Date(b.date)-new Date(a.date));
  return `${childHeader()}<section class="card"><h3>Journal du jour</h3><div class="two-col"><div><label>Sommeil</label><input id="jSleep" placeholder="10 h 30"></div><div><label>Température</label><input id="jTemp" placeholder="36,8 °C"></div><div><label>Alimentation</label><input id="jFood" placeholder="Bon appétit"></div><div><label>Humeur</label><input id="jMood" placeholder="Joyeux"></div><div><label>Selles</label><input id="jStool" placeholder="Normales"></div><div><label>Activité</label><input id="jActivity" placeholder="Jeux, parc"></div></div><label>Notes</label><textarea id="jNotes" placeholder="Très actif aujourd’hui, pas de fièvre..."></textarea><button class="btn green" onclick="addJournal()">Enregistrer</button></section>
  <section class="card"><h3>Entrées récentes</h3>${entries.map(j=>`<div class="list-item"><div><b>${fmt(j.date,{day:'2-digit',month:'short',year:'numeric'})}</b><br><small class="muted">Sommeil ${j.sleep||'-'} · Temp. ${j.temp||'-'} · Humeur ${j.mood||'-'}</small><div class="small">${j.notes||''}</div></div></div>`).join('') || `<div class="empty">Aucune note quotidienne.</div>`}</section>`;
}
function addJournal(){ state.journal.push({id:uid(), childId:child().id, date:new Date().toISOString(), sleep:$('jSleep').value, food:$('jFood').value, temp:$('jTemp').value, mood:$('jMood').value, stool:$('jStool').value, activity:$('jActivity').value, notes:$('jNotes').value}); persist(); }

function docs(){
  setTitle('Documents'); const records=state.documents.filter(d=>d.childId===child().id).sort((a,b)=>new Date(b.date)-new Date(a.date));
  return `${childHeader()}<section class="card"><h3>Ajouter un document</h3><p class="muted small">Cette version garde le nom et la catégorie du document. Pour les fichiers lourds, garde-les dans iCloud/Drive et note le lien ou la référence.</p><div class="two-col"><div><label>Type</label><select id="dType"><option>Carnet de vaccination</option><option>Ordonnance</option><option>Analyse</option><option>Radiographie</option><option>Compte rendu</option><option>Autre</option></select></div><div><label>Date</label><input id="dDate" type="date" value="${isoToday()}"></div></div><label>Titre</label><input id="dTitle" placeholder="Ordonnance - antibiotique"><label>Fichier</label><input id="dFile" type="file"><label>Note / lien</label><textarea id="dNote" placeholder="Lien iCloud, remarque, médecin..."></textarea><button class="btn orange" onclick="addDoc()">+ Ajouter document</button></section>
  <section class="card"><h3>Liste documents</h3>${records.map(d=>`<div class="list-item"><div class="row"><div class="list-icon">📄</div><div><b>${d.title}</b><br><small class="muted">${d.type} · ${fmt(d.date)} · ${d.filename||'sans fichier'}</small><div class="small">${d.note||''}</div></div></div></div>`).join('') || `<div class="empty">Aucun document enregistré.</div>`}</section>`;
}
function addDoc(){ const file=$('dFile').files[0]; state.documents.push({id:uid(), childId:child().id, type:$('dType').value, date:$('dDate').value || isoToday(), title:$('dTitle').value.trim() || 'Document', filename:file?.name || '', size:file?.size || 0, note:$('dNote').value.trim()}); persist(); }

function settings(){
  setTitle('Réglages'); const c=child();
  return `${childHeader()}<section class="card"><h3>Profil enfant</h3><div class="two-col"><div><label>Nom</label><input id="cName" value="${esc(c.name)}"></div><div><label>Emoji/photo</label><input id="cPhoto" value="${esc(c.photo||'👶')}"></div><div><label>Date de naissance</label><input id="cBirth" type="date" value="${c.birth}"></div><div><label>Sexe</label><input id="cSex" value="${esc(c.sex||'')}"></div><div><label>Groupe sanguin</label><input id="cBlood" value="${esc(c.blood||'')}"></div><div><label>Médecin</label><input id="cDoctor" value="${esc(c.doctor||'')}"></div></div><label>Allergies</label><input id="cAllergies" value="${esc(c.allergies||'')}"><label>Contact urgence</label><input id="cEmergency" value="${esc(c.emergency||'')}"><button class="btn" onclick="updateChild()">Enregistrer le profil</button></section>
  <section class="card"><h3>Sauvegarde & synchronisation</h3><div class="list-item"><div><b>Sauvegarde automatique locale</b><br><small class="muted">À chaque ajout/modification dans Safari</small></div><span class="pill ok">Activée</span></div><div class="inline-actions"><button class="btn orange" onclick="exportData()">Exporter JSON</button><button class="btn secondary" onclick="newChild()">Ajouter enfant</button></div><label>Importer sauvegarde JSON</label><input type="file" accept="application/json" onchange="importData(event)"><button class="btn pink" onclick="resetDemo()">Réinitialiser démo</button></section>`;
}
function esc(s){ return String(s||'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }
function updateChild(){ Object.assign(child(), {name:$('cName').value, photo:$('cPhoto').value, birth:$('cBirth').value, sex:$('cSex').value, blood:$('cBlood').value, doctor:$('cDoctor').value, allergies:$('cAllergies').value, emergency:$('cEmergency').value}); persist(); }
function newChild(){ const name=prompt('Nom de l’enfant ?'); if(!name) return; const id=uid(); state.children.push({id,name,birth:isoToday(),sex:'',blood:'',allergies:'',doctor:'',emergency:'',photo:'👶',notes:''}); selectedChildId=id; persist(); }
function resetDemo(){ if(confirm('Effacer les données locales et remettre la démo ?')){ state=seedState(); selectedChildId=state.children[0].id; persist(); } }
function exportData(){ const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`croissance-registre-${isoToday()}.json`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),800); toast('Export JSON prêt'); }
function importData(e){ const f=e.target.files[0]; if(!f) return; const reader=new FileReader(); reader.onload=()=>{ try{ const data=JSON.parse(reader.result); if(!data.children) throw new Error('bad'); state=data; selectedChildId=state.children[0]?.id; persist(); toast('Import réussi'); }catch{ alert('Fichier invalide'); } }; reader.readAsText(f); }

$('backupBtn').addEventListener('click', exportData);
document.querySelectorAll('.tabbar button').forEach(b=>b.addEventListener('click',()=>setPage(b.dataset.page)));
if('serviceWorker' in navigator){ window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{})); }
render();
