'use strict';

const MOVEMENTS_KEY = 'mi_finanzas_movimientos_v1';
const BUDGETS_KEY = 'mi_finanzas_presupuestos_v2';
const SETTINGS_KEY = 'mi_finanzas_ajustes_v2';
const APP_VERSION = '1.6.12';
const $ = (id) => document.getElementById(id);

// Estado explícito del formulario principal: evita que CSS o el navegador
// restauren el modal visible al cargar una página o reanudar una PWA.
function setMovementModalVisible(visible) {
  const modal = $('modal');
  if (!modal) return;
  modal.classList.toggle('hidden', !visible);
  if (visible) modal.removeAttribute('hidden');
  else modal.setAttribute('hidden', '');
  modal.setAttribute('aria-hidden', visible ? 'false' : 'true');
}
// El script se carga al final del body, así que el modal ya existe aquí.
setMovementModalVisible(false);
const DEFAULT_CATEGORIES = ['Alimentación','Transporte','Vivienda','Servicios','Salud','Entretenimiento','Educación','Compras','Pago de deuda','Mascotas','Viajes','Otros'];
let CATEGORIES = [...DEFAULT_CATEGORIES];
const TYPE_LABELS = { income:'Ingreso', expense:'Gasto', saving:'Ahorro', debt:'Deuda' };
const TYPE_ICONS = { income:'↙', expense:'↗', saving:'◇', debt:'▤' };
const TYPE_SIGNS = { income:'+', expense:'−', saving:'−', debt:'+' };
const TYPE_COLORS = { income:'green', expense:'red', saving:'blue', debt:'orange' };
const COLOR_THEMES = {
  emerald:{bg:'#0b1210',panel:'#141f1b',panel2:'#1d2b24',accent:'#78d7a2',text:'#eef5f0',muted:'#9aafa3',line:'#304239',red:'#ef9b9b',blue:'#91bde7',orange:'#e7b77e'},
  ocean:{bg:'#0a1119',panel:'#131e29',panel2:'#1c2c3a',accent:'#73c9ef',text:'#edf6fc',muted:'#9fb4c4',line:'#2a4050',red:'#f09b9e',blue:'#94c9f4',orange:'#e7bd86'},
  violet:{bg:'#120e19',panel:'#1d1728',panel2:'#2a2039',accent:'#c0a0ff',text:'#f5f0ff',muted:'#b5a8c9',line:'#3b2e4d',red:'#f0a0ad',blue:'#a6b7f2',orange:'#e9bd91'},
  rose:{bg:'#180e14',panel:'#251720',panel2:'#35212e',accent:'#f09fbd',text:'#fff1f6',muted:'#c4a8b5',line:'#49303d',red:'#f38e9a',blue:'#a5c8ed',orange:'#edc18e'},
  amber:{bg:'#171209',panel:'#241d12',panel2:'#342a19',accent:'#eac16f',text:'#fff8e9',muted:'#c2b394',line:'#493a22',red:'#f09a91',blue:'#9dbde4',orange:'#e7bd7e'},
  graphite:{bg:'#101216',panel:'#1a1e24',panel2:'#272d35',accent:'#b6c5d6',text:'#f1f4f8',muted:'#a7b0bd',line:'#39414c',red:'#ee9999',blue:'#9fc7ef',orange:'#e9bd86'},
  light:{bg:'#f1f6f2',panel:'#ffffff',panel2:'#e8f0ea',accent:'#17824f',text:'#17251c',muted:'#627267',line:'#d4e1d8',red:'#bd4c55',blue:'#356f9f',orange:'#9b671f'},
  pastelMint:{bg:'#F2F8F4',panel:'#FFFFFF',panel2:'#E7F1EA',accent:'#86C9A8',text:'#26382E',muted:'#738478',line:'#D9E8DE',red:'#D99098',blue:'#91B9DA',orange:'#D8B186'},
  pastelSage:{bg:'#F5F7F0',panel:'#FFFFFF',panel2:'#E9EFE2',accent:'#A9BE91',text:'#30392D',muted:'#7B8575',line:'#DDE5D4',red:'#D99A99',blue:'#9ABBD5',orange:'#D9B98D'},
  pastelSky:{bg:'#F2F7FB',panel:'#FFFFFF',panel2:'#E6F0F7',accent:'#89C4E2',text:'#263846',muted:'#758A98',line:'#D7E5EE',red:'#D9969A',blue:'#85B9E1',orange:'#D5B28A'},
  pastelLavender:{bg:'#F7F4FA',panel:'#FFFFFF',panel2:'#EEE8F5',accent:'#B8A5D5',text:'#342F3E',muted:'#847B91',line:'#E2D9ED',red:'#D99BAE',blue:'#9CB8DC',orange:'#D9B68F'},
  pastelRose:{bg:'#FBF4F6',panel:'#FFFFFF',panel2:'#F4E8ED',accent:'#DFA4B8',text:'#3E2D35',muted:'#927D87',line:'#EEDBE3',red:'#D98991',blue:'#9CB9D6',orange:'#DAB58F'},
  pastelPeach:{bg:'#FBF5EF',panel:'#FFFFFF',panel2:'#F5EBDD',accent:'#E6B58F',text:'#42352B',muted:'#918072',line:'#EADCCB',red:'#D98F8D',blue:'#98BBD6',orange:'#DAB17B'},
  pastelButter:{bg:'#FAF8F0',panel:'#FFFFFF',panel2:'#F3EEDC',accent:'#D6C27F',text:'#3F3A2B',muted:'#8D876F',line:'#EAE3CC',red:'#D99791',blue:'#9ABBD7',orange:'#D9B17A'},
  pastelPeriwinkle:{bg:'#F3F5FB',panel:'#FFFFFF',panel2:'#E8ECF7',accent:'#A2AED8',text:'#2E3446',muted:'#7C8298',line:'#DDE2F0',red:'#D997A1',blue:'#8EBBD8',orange:'#D9B58E'}
};

function localToday(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function currentMonth(){return localToday().slice(0,7);}
function monthFromDate(date){return String(date||'').slice(0,7);}
function monthDate(month){const [y,m]=month.split('-').map(Number);return new Date(y,m-1,1);}
function monthText(month){return monthDate(month).toLocaleDateString('es-CO',{month:'long',year:'numeric'});}
function shiftMonth(month,delta){const d=monthDate(month);d.setMonth(d.getMonth()+delta);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;}
function fmtMoney(value){return new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(Number(value)||0);}
function normalizeMovementType(type){
  const raw=String(type??'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const aliases={ingreso:'income',income:'income',gasto:'expense',expense:'expense',ahorro:'saving',ahorros:'saving',saving:'saving',deuda:'debt',deudas:'debt',debt:'debt',obligacion:'debt',liability:'debt'};
  return aliases[raw]||raw;
}
function movementEffect(item){
  const type=normalizeMovementType(item?.type);
  const value=Math.abs(Number(item?.value)||0);
  if(type==='income')return value;
  if(type==='expense'||type==='saving')return -value;
  // Registrar una obligación no mueve dinero de la cuenta o efectivo disponible.
  if(type==='debt')return 0;
  return 0;
}
function parseMoney(value){const digits=String(value??'').replace(/[^0-9]/g,'');return digits?Number(digits):0;}
function formatMoneyInput(value){const amount=parseMoney(value);return amount?`$${new Intl.NumberFormat('es-CO',{maximumFractionDigits:0}).format(amount)}`:'';}
function handleMoneyInput(input){const start=input.selectionStart??input.value.length;const before=input.value.slice(0,start).replace(/[^0-9]/g,'').length;const formatted=formatMoneyInput(input.value);input.value=formatted;let pos=formatted.length;if(before){let seen=0;pos=0;while(pos<formatted.length&&seen<before){if(/[0-9]/.test(formatted[pos]))seen++;pos++;}}try{input.setSelectionRange(pos,pos);}catch(_){}}
function iconSvg(type){const paths={income:'<path d="M12 19V5m-6 6 6-6 6 6"/>',expense:'<path d="M5 12h14"/>',saving:'<path d="m12 3 9 9-9 9-9-9 9-9Z"/>',debt:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'};return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[type]||'<circle cx="12" cy="12" r="8"/>'}</svg>`;}
function fmtDate(date){if(!date)return '';const [y,m,d]=date.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('es-CO',{day:'2-digit',month:'short',year:'numeric'});}
function esc(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function safeRead(key,fallback){try{const value=localStorage.getItem(key);return value?JSON.parse(value):fallback;}catch(error){console.warn(`No se pudo leer ${key}`,error);return fallback;}}
function safeWrite(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch(error){console.error('No se pudo guardar localmente',error);showToast('No se pudo guardar la información. Revisa el espacio disponible.','error');return false;}}


// Copias de seguridad portables. Se exportan los mismos datos que se guardan
// localmente, para restaurarlos en otro navegador o teléfono sin depender del equipo anterior.
const BACKUP_FORMAT = 'mi-finanzas-backup';
const BACKUP_SCHEMA_VERSION = 1;
function createBackupPayload(){
  return {
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    app: 'Mi Finanzas',
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      movements: movements.map(item => ({...item})),
      budgets: JSON.parse(JSON.stringify(budgets || {})),
      settings: JSON.parse(JSON.stringify({...settings, categories: [...CATEGORIES]}))
    }
  };
}
function isBackupObject(value){
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function validateBackupPayload(payload){
  if(!isBackupObject(payload) || payload.format !== BACKUP_FORMAT){
    throw new Error('El archivo no corresponde a una copia de Mi Finanzas.');
  }
  if(Number(payload.schemaVersion) !== BACKUP_SCHEMA_VERSION){
    throw new Error('La copia utiliza una versión de formato que esta aplicación no reconoce.');
  }
  const data = payload.data;
  if(!isBackupObject(data) || !Array.isArray(data.movements) || !isBackupObject(data.budgets) || !isBackupObject(data.settings)){
    throw new Error('La copia está incompleta o dañada: faltan movimientos, presupuestos o ajustes.');
  }
  data.movements.forEach((item,index)=>{
    if(!isBackupObject(item)) throw new Error(`El movimiento ${index+1} no tiene un formato válido.`);
    const type = normalizeMovementType(item.type);
    if(!['income','expense','saving','debt'].includes(type)) throw new Error(`El tipo del movimiento ${index+1} no es válido.`);
    const value = Number(item.value);
    if(!Number.isFinite(value) || value < 0) throw new Error(`El valor del movimiento ${index+1} no es válido.`);
  });
  for(const [month,monthBudgets] of Object.entries(data.budgets)){
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !isBackupObject(monthBudgets)) throw new Error(`Los presupuestos de ${month} no tienen un formato válido.`);
    for(const [category,raw] of Object.entries(monthBudgets)){
      const amount = Number(raw);
      if(!Number.isFinite(amount) || amount < 0) throw new Error(`El límite de «${category}» en ${month} no es válido.`);
    }
  }
  const initialBalance = Number(data.settings.initialBalance ?? 0);
  if(!Number.isFinite(initialBalance) || initialBalance < 0) throw new Error('El saldo inicial de la copia no es válido.');
  return data;
}
async function exportBackup(){
  try{
    const payload = createBackupPayload();
    const blob = new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'});
    if(blob.size < 40) throw new Error('La copia generada está vacía.');
    const date = new Date().toISOString().slice(0,10);
    await deliverFile(blob,`Mi_Finanzas_Respaldo_${date}.json`,'application/json','Copia de seguridad');
  }catch(error){
    console.error('Error exportando la copia de seguridad:',error);
    showToast(`No se pudo exportar la copia: ${error.message || error}`,'error',7500);
  }
}
function readBackupFile(file){
  if(typeof file.text === 'function') return file.text();
  return new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.onload = ()=>resolve(String(reader.result || ''));
    reader.onerror = ()=>reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.readAsText(file,'UTF-8');
  });
}
async function importBackupFile(file){
  if(!file) return;
  if(file.size > 20 * 1024 * 1024) throw new Error('El archivo supera el tamaño máximo de 20 MB.');
  const raw = await readBackupFile(file);
  let payload;
  try{ payload = JSON.parse(raw); }
  catch(_){ throw new Error('El archivo no es un JSON válido o está dañado.'); }
  const data = validateBackupPayload(payload);
  const confirmed = await askConfirm({
    title:'¿Restaurar esta copia?',
    message:`Se importarán ${data.movements.length} movimientos. Los datos actuales de este dispositivo serán reemplazados. Esta acción no se puede deshacer.`,
    confirmText:'Restaurar copia',
    danger:true
  });
  if(!confirmed) return;

  const keys = [MOVEMENTS_KEY,BUDGETS_KEY,SETTINGS_KEY];
  const previous = Object.fromEntries(keys.map(key=>[key,localStorage.getItem(key)]));
  try{
    localStorage.setItem(MOVEMENTS_KEY,JSON.stringify(data.movements));
    localStorage.setItem(BUDGETS_KEY,JSON.stringify(data.budgets));
    localStorage.setItem(SETTINGS_KEY,JSON.stringify(data.settings));
  }catch(error){
    // Si falla alguna escritura, restituye las tres claves originales.
    for(const key of keys){
      try{ if(previous[key] === null) localStorage.removeItem(key); else localStorage.setItem(key,previous[key]); }
      catch(rollbackError){ console.error('No se pudo revertir una clave durante la restauración:',rollbackError); }
    }
    throw new Error('No hubo espacio suficiente para restaurar la copia. Los datos anteriores se conservaron en la medida permitida por el navegador.');
  }
  showToast('Copia restaurada. La aplicación se actualizará…','success',2500);
  setTimeout(()=>window.location.reload(),900);
}

let toastTimer=null;
function showToast(message,type='success',duration=3600){const host=$('toastHost');if(!host){console.info(message);return;}host.textContent=message;host.className=`toast show ${type}`;host.setAttribute('role','status');clearTimeout(toastTimer);toastTimer=setTimeout(()=>host.classList.remove('show'),duration);}
function askConfirm({title='¿Confirmas esta acción?',message='Esta acción no se puede deshacer.',confirmText='Confirmar',danger=false}={}){return new Promise(resolve=>{const modal=$('confirmModal');if(!modal){resolve(window.confirm(message));return;}$('confirmTitle').textContent=title;$('confirmMessage').textContent=message;$('confirmAction').textContent=confirmText;$('confirmAction').classList.toggle('danger',danger);modal.classList.remove('hidden');const finish=value=>{modal.classList.add('hidden');$('confirmAction').removeEventListener('click',yes);$('cancelConfirm').removeEventListener('click',no);modal.removeEventListener('click',outside);resolve(value);};const yes=()=>finish(true),no=()=>finish(false),outside=e=>{if(e.target===modal)finish(false);};$('confirmAction').addEventListener('click',yes);$('cancelConfirm').addEventListener('click',no);modal.addEventListener('click',outside);});}
function notifyDevice(title,body,id){if(window.MiFinanzasNative?.notify){window.MiFinanzasNative.notify(title,body,id).catch(error=>console.warn('Notificación del sistema no disponible:',error));}}

let movements = safeRead(MOVEMENTS_KEY,[]);
if(!Array.isArray(movements)) movements=[];
movements=movements.map((m,i)=>({...m,type:normalizeMovementType(m.type),id:m.id||`legacy-${m.created||i}`,value:Math.abs(Number(m.value)||0),created:Number(m.created)||Date.now(),notes:m.notes||''}));
let storedSettings=safeRead(SETTINGS_KEY,null);
const inferredStart=movements.length?movements.map(x=>monthFromDate(x.date)).filter(Boolean).sort()[0]:currentMonth();
let settings=storedSettings&&typeof storedSettings==='object'?storedSettings:{initialBalance:0,startMonth:inferredStart};
settings.initialBalance=Number(settings.initialBalance)||0;
settings.startMonth=settings.startMonth||inferredStart;
settings.themePreset=settings.themePreset||'emerald';settings.colors=settings.colors||COLOR_THEMES[settings.themePreset]||COLOR_THEMES.emerald;
let budgets=safeRead(BUDGETS_KEY,{});if(!budgets||typeof budgets!=='object')budgets={};
const historicCategories = [
  ...movements.filter(m=>normalizeMovementType(m.type)==='expense').map(m=>m.category),
  ...Object.values(budgets).flatMap(month=>month&&typeof month==='object'?Object.keys(month):[])
].filter(Boolean);
const configuredCategories = Array.isArray(settings.categories)?settings.categories:DEFAULT_CATEGORIES;
CATEGORIES = [...new Set([...configuredCategories,...historicCategories].map(x=>String(x).trim()).filter(Boolean))];
if(!CATEGORIES.length)CATEGORIES=[...DEFAULT_CATEGORIES];
settings.categories=CATEGORIES;
// Si había movimientos anteriores al mes de inicio y no se configuró un saldo inicial,
// el primer movimiento disponible se toma como punto de partida para no perder el arrastre.
const earliestMovementMonth=movements.map(m=>monthFromDate(m.date)).filter(Boolean).sort()[0];
if(earliestMovementMonth && Number(settings.initialBalance)===0 && earliestMovementMonth<settings.startMonth){settings.startMonth=earliestMovementMonth;}
let selectedMonth=currentMonth();

function persistMovements(){return safeWrite(MOVEMENTS_KEY,movements);}
function persistBudgets(){return safeWrite(BUDGETS_KEY,budgets);}
function persistSettings(){return safeWrite(SETTINGS_KEY,settings);}
function sum(list,filter){return list.filter(filter).reduce((total,item)=>total+(Number(item.value)||0),0);}
function normalizeDebtCategory(value){return String(value??'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');}
function isDebtPayment(item){return normalizeMovementType(item?.type)==='expense'&&normalizeDebtCategory(item?.category)==='pago de deuda';}
// Calcula la deuda pendiente acumulada hasta el mes consultado. Los abonos son
// gastos normales, por lo que también reducen el efectivo disponible.
function outstandingDebt(month){
  const history=movements.filter(m=>monthFromDate(m.date)<=month);
  const incurred=sum(history,m=>normalizeMovementType(m.type)==='debt');
  const paid=sum(history,isDebtPayment);
  return Math.max(0,incurred-paid);
}
function monthMovements(month){return movements.filter(m=>monthFromDate(m.date)===month);}
function monthSums(month){const list=monthMovements(month);return{list,income:sum(list,x=>normalizeMovementType(x.type)==='income'),expense:sum(list,x=>normalizeMovementType(x.type)==='expense'),saving:sum(list,x=>normalizeMovementType(x.type)==='saving'),debt:sum(list,x=>normalizeMovementType(x.type)==='debt')};}
// Ahorro acumulado: suma todos los movimientos de ahorro hasta el mes consultado.
function cumulativeSavings(month){return sum(movements.filter(m=>monthFromDate(m.date)<=month),m=>normalizeMovementType(m.type)==='saving');}

// Calcula el saldo inicial de un mes a partir del saldo inicial configurado y todos los cierres anteriores.
function openingBalance(month){
  const start=settings.startMonth||currentMonth();
  let balance=month>=start?(Number(settings.initialBalance)||0):0;
  for(const item of movements){
    const movementMonth=monthFromDate(item.date);
    const shouldCarry=month>=start?(movementMonth>=start&&movementMonth<month):(movementMonth<month);
    if(shouldCarry)balance+=movementEffect(item);
  }
  return balance;
}
function ledger(month){
  const t=monthSums(month);
  const opening=openingBalance(month);
  // Las deudas nuevas no reducen efectivo; sus abonos ya forman parte de gastos.
  const closing=opening+t.income-t.expense-t.saving;
  const debtPayments=sum(t.list,isDebtPayment);
  return{...t,opening,closing,outflow:t.expense+t.saving,debtPayments,outstandingDebt:outstandingDebt(month)};
}
function expenseByCategory(month,category){return sum(monthMovements(month),m=>normalizeMovementType(m.type)==='expense'&&m.category===category);}
function amountClass(type){return TYPE_COLORS[normalizeMovementType(type)]||'';}
function amountText(m){const type=normalizeMovementType(m.type);const sign=TYPE_SIGNS[type]||'';return `${sign}${sign? ' ':''}${fmtMoney(Math.abs(Number(m.value)||0))}`;}

function movementRow(m,showActions=true){
  const note=m.notes?` · ${esc(m.notes)}`:'';
  return `<article class="movement"><div class="bubble ${amountClass(m.type)}">${iconSvg(normalizeMovementType(m.type))}</div><div class="desc"><b>${esc(m.description)}</b><small>${esc(TYPE_LABELS[normalizeMovementType(m.type)]||m.type)} · ${esc(m.category||'Sin categoría')} · ${fmtDate(m.date)}${note}</small></div><strong class="${amountClass(m.type)}">${amountText(m)}</strong>${showActions?`<button class="edit-move" type="button" data-edit="${esc(m.id)}" aria-label="Editar movimiento">✎</button><button class="delete-move" type="button" data-delete="${esc(m.id)}" aria-label="Eliminar movimiento">×</button>`:''}</article>`;
}
function attachDeleteHandlers(root){
  root.querySelectorAll('[data-delete]').forEach(button=>button.addEventListener('click',async()=>{const id=button.dataset.delete;const item=movements.find(x=>x.id===id);if(!item)return;const accepted=await askConfirm({title:'Eliminar movimiento',message:`¿Quieres eliminar “${item.description}”? El saldo y los totales del mes se recalcularán.`,confirmText:'Eliminar',danger:true});if(!accepted)return;movements=movements.filter(x=>x.id!==id);if(persistMovements()){renderAll();showToast('Movimiento eliminado.','success');}}));
  root.querySelectorAll('[data-edit]').forEach(button=>button.addEventListener('click',()=>editMovement(button.dataset.edit)));
}
function setSelectedMonth(month){if(!/^\d{4}-\d{2}$/.test(month))return;selectedMonth=month;['dashboardMonth','budgetMonth','historyMonth'].forEach(id=>{if($(id))$(id).value=month;});renderAll();if($('settingsView').classList.contains('active'))renderSettings();}

function renderDashboard(){
  const t=ledger(selectedMonth);
  $('balance').textContent=fmtMoney(t.closing);
  $('balance').classList.toggle('negative',t.closing<0);
  $('openingBalance').textContent=fmtMoney(t.opening);
  $('incomeTotal').textContent=fmtMoney(t.income);
  $('expenseTotal').textContent=fmtMoney(t.expense);
  $('savingTotal').textContent=fmtMoney(t.saving);
  $('savingAccumulated').textContent=fmtMoney(cumulativeSavings(selectedMonth));
  $('debtTotal').textContent=fmtMoney(t.outstandingDebt);
  $('flowOpening').textContent=fmtMoney(t.opening);
  $('flowIncome').textContent=fmtMoney(t.income);
  $('flowOut').textContent=fmtMoney(t.outflow);
  // Mostrar únicamente el mes: nunca incluir el número de versión en esta tarjeta.
  $('monthLabel').textContent=monthText(selectedMonth);
  $('savingBar').style.width=(t.income?Math.min(100,t.saving/t.income*100):0)+'%';
  const recent=[...t.list].sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created).slice(0,6);
  const target=$('recent');target.className='list'+(recent.length?'':' empty');target.innerHTML=recent.length?recent.map(m=>movementRow(m)).join(''):'Aún no tienes movimientos en este mes.';attachDeleteHandlers(target);
}

function renderBudget(){
  const t=ledger(selectedMonth);const monthBudget=budgets[selectedMonth]||{};
  const totalAssigned=CATEGORIES.reduce((s,c)=>s+(Number(monthBudget[c])||0),0);
  const totalSpent=sum(t.list,m=>normalizeMovementType(m.type)==='expense');
  $('budgetCarry').textContent=fmtMoney(t.opening);
  $('budgetAssigned').textContent=fmtMoney(totalAssigned);
  $('budgetSpent').textContent=fmtMoney(totalSpent);
  $('budgetRemaining').textContent=fmtMoney(totalAssigned-totalSpent);
  $('budgetMonthBalance').textContent=fmtMoney(t.closing);
  const host=$('budgetList');host.innerHTML=CATEGORIES.map(category=>{
    const limit=Number(monthBudget[category])||0;const spent=expenseByCategory(selectedMonth,category);const percent=limit>0?spent/limit*100:0;const width=Math.min(100,percent);const status=limit>0?(percent>=100?'over':percent>=80?'warn':''):'none';const alert=limit===0?'Define un límite para controlar esta categoría':percent>=100?'Superaste el límite':percent>=80?'Estás cerca del límite':'Dentro del presupuesto';
    return `<div class="budget-row"><div class="budget-row-top"><label>${esc(category)}</label><b class="budget-limit-value">${limit>0?fmtMoney(limit):'Sin límite'}</b></div><div class="budget-row-meta"><span>Gastado: ${fmtMoney(spent)}</span><span>${limit>0?`${Math.round(percent)}% · ${fmtMoney(limit-spent)} restante`:'Configura un límite en Ajustes'}</span></div><div class="budget-track"><span class="${status}" style="width:${width}%"></span></div><div class="budget-alert ${status==='none'?'':status}">${alert}</div></div>`;
  }).join('');
}
function saveMonthlyBudgets(){saveSettingsBudgets();}

function renderHistory(){
  const t=ledger(selectedMonth);$('historyIncome').textContent=fmtMoney(t.income);$('historyExpense').textContent=fmtMoney(t.expense);$('historyOpening').textContent=fmtMoney(t.opening);$('historyClosing').textContent=fmtMoney(t.closing);$('historySavingAccumulated').textContent=fmtMoney(cumulativeSavings(selectedMonth));
  const filter=$('historyFilter').value;const list=[...t.list].filter(m=>filter==='all'||m.type===filter).sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created);
  const host=$('historyList');host.className='list'+(list.length?'':' empty');host.innerHTML=list.length?list.map(m=>movementRow(m)).join(''):`No hay movimientos ${filter==='all'?'':'de este tipo '}en ${monthText(selectedMonth)}.`;attachDeleteHandlers(host);
}
function renderSettings(){
  $('initialBalance').value=formatMoneyInput(settings.initialBalance);$('startMonth').value=settings.startMonth||currentMonth();
  $('settingsBudgetMonth').textContent=monthText(selectedMonth);
  const monthBudget=budgets[selectedMonth]||{};
  $('settingsBudgetList').innerHTML=CATEGORIES.map((category,i)=>`<div class="budget-row settings-budget-row"><div class="budget-row-top"><label for="settings-limit-${i}">${esc(category)}</label><input id="settings-limit-${i}" data-settings-budget="${esc(category)}" type="text" data-money-input inputmode="numeric" autocomplete="off" placeholder="Sin límite" value="${formatMoneyInput(monthBudget[category])}"></div><small class="category-limit-caption">Tope mensual en COP</small></div>`).join('');
  $('categoryList').innerHTML=CATEGORIES.map(category=>`<div class="category-item"><span class="category-name">${esc(category)}</span><div class="category-actions"><button class="secondary category-action" type="button" data-rename-category="${esc(category)}">Editar nombre</button><button class="danger-ghost category-action" type="button" data-remove-category="${esc(category)}" aria-label="Eliminar ${esc(category)}">×</button></div></div>`).join('');
  $('categoryList').querySelectorAll('[data-rename-category]').forEach(button=>button.addEventListener('click',()=>renameCategory(button.dataset.renameCategory)));
  $('categoryList').querySelectorAll('[data-remove-category]').forEach(button=>button.addEventListener('click',()=>removeCategory(button.dataset.removeCategory)));
  const colors={...COLOR_THEMES.emerald,...(settings.colors||{})};$('themePreset').value=settings.themePreset||'emerald';
  $('colorBg').value=colors.bg;$('colorPanel').value=colors.panel;$('colorPanel2').value=colors.panel2;$('colorAccent').value=colors.accent;$('colorText').value=colors.text;$('colorMuted').value=colors.muted;$('colorLine').value=colors.line;
  updateThemePreview(colors);
  renderColorControls(colors);
  renderThemeGallery();
}
function renderThemeGallery(){
  const active=settings.themePreset||'emerald';
  document.querySelectorAll('[data-theme-select]').forEach(button=>{
    const selected=button.dataset.themeSelect===active;
    button.classList.toggle('selected',selected);
    button.setAttribute('aria-pressed',selected?'true':'false');
  });
}
function saveSettingsBudgets(){const next={...(budgets[selectedMonth]||{})};document.querySelectorAll('[data-settings-budget]').forEach(input=>{next[input.dataset.settingsBudget]=Math.max(0,parseMoney(input.value));});budgets[selectedMonth]=next;if(persistBudgets()){renderBudget();showToast(`Límites de ${monthText(selectedMonth)} guardados.`);for(const category of CATEGORIES){const limit=Number(next[category])||0;const spent=expenseByCategory(selectedMonth,category);if(limit>0&&spent>=limit){const body=`${category}: ya llevas ${fmtMoney(spent)} frente a un límite de ${fmtMoney(limit)}.`;notifyDevice('Límite de presupuesto superado',body,Math.floor(Date.now()/1000));showToast(body,'error',6000);break;}if(limit>0&&spent/limit>=.8){const body=`${category}: ya utilizaste ${Math.round(spent/limit*100)}% de tu límite.`;notifyDevice('Estás cerca de tu límite',body,Math.floor(Date.now()/1000));showToast(body,'warning',6000);break;}}}}
function refreshExpenseCategories(){const select=$('category');if(!select)return;const selected=select.value;const type=$('entryTypeSelect').value;const options=categoryOptionsForType(type);select.innerHTML=options.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');select.value=options.includes(selected)?selected:(options[0]||'Otros');}
function categoryOptionsForType(type){if(type==='income')return ['Salario','Ingresos extra','Ventas','Otros ingresos'];if(type==='saving')return ['Ahorro','Fondo de emergencia','Inversión','Meta personal'];if(type==='debt')return ['Tarjeta de crédito','Préstamo','Crédito','Otra deuda'];return CATEGORIES;}
function addCategory(){const input=$('newCategory');const name=input.value.trim().replace(/\s+/g,' ');if(!name){showToast('Escribe el nombre de la categoría.','warning');return;}if(name.length>32){showToast('El nombre admite hasta 32 caracteres.','warning');return;}if(CATEGORIES.some(c=>c.toLocaleLowerCase('es')===name.toLocaleLowerCase('es'))){showToast('Esa categoría ya existe.','warning');return;}CATEGORIES.push(name);settings.categories=[...CATEGORIES];if(persistSettings()){input.value='';renderSettings();renderBudget();refreshExpenseCategories();showToast(`Categoría “${name}” creada.`);}}
function renameCategory(oldName){const proposed=prompt(`Nuevo nombre para “${oldName}”:`,oldName);if(proposed===null)return;const newName=proposed.trim().replace(/\s+/g,' ');if(!newName||newName.length>32){showToast('Escribe un nombre de entre 1 y 32 caracteres.','warning');return;}if(CATEGORIES.some(c=>c.toLocaleLowerCase('es')===newName.toLocaleLowerCase('es')&&c!==oldName)){showToast('Ya existe una categoría con ese nombre.','warning');return;}CATEGORIES=CATEGORIES.map(c=>c===oldName?newName:c);movements=movements.map(m=>m.category===oldName?{...m,category:newName,updated:Date.now()}:m);for(const month of Object.keys(budgets)){if(Object.prototype.hasOwnProperty.call(budgets[month],oldName)){const value=budgets[month][oldName];delete budgets[month][oldName];budgets[month][newName]=value;}}settings.categories=[...CATEGORIES];if(persistSettings()&&persistMovements()&&persistBudgets()){renderSettings();renderAll();refreshExpenseCategories();showToast('Nombre de categoría actualizado.');}}
async function removeCategory(name){if(CATEGORIES.length<=1){showToast('Mantén al menos una categoría para registrar gastos.','warning');return;}const used=movements.some(m=>m.category===name);const hasLimit=Object.values(budgets).some(b=>b&&Object.prototype.hasOwnProperty.call(b,name));if(used){showToast('Esta categoría tiene movimientos. Edita su nombre para conservar el historial.','warning',5000);return;}const accepted=await askConfirm({title:'Eliminar categoría',message:hasLimit?`“${name}” tiene límites guardados en meses anteriores. ¿Eliminar la categoría y esos límites?`:`¿Eliminar la categoría “${name}”?`,confirmText:'Eliminar',danger:true});if(!accepted)return;CATEGORIES=CATEGORIES.filter(c=>c!==name);for(const month of Object.keys(budgets))if(budgets[month]&&typeof budgets[month]==='object')delete budgets[month][name];settings.categories=[...CATEGORIES];if(persistSettings()&&persistBudgets()){renderSettings();renderBudget();refreshExpenseCategories();showToast('Categoría eliminada.');}}
const COLOR_CONTROL_META={colorBg:'Fondo de la aplicación',colorPanel:'Tarjetas principales',colorPanel2:'Superficies secundarias',colorAccent:'Color de acento',colorText:'Texto principal',colorMuted:'Texto secundario',colorLine:'Bordes y separadores'};
function renderColorControls(colors){for(const id of Object.keys(COLOR_CONTROL_META)){const value=$(id)?.value||'#ffffff';const normalized=String(value).toUpperCase();const swatch=$(`swatch-${id}`),hex=$(`hex-${id}`);if(swatch)swatch.style.setProperty('--chosen-color',normalized);if(hex)hex.textContent=normalized;}}
function colorSettingsFromInputs(){return{bg:$('colorBg').value,panel:$('colorPanel').value,panel2:$('colorPanel2').value,accent:$('colorAccent').value,text:$('colorText').value,muted:$('colorMuted').value,line:$('colorLine').value,...{red:(settings.colors||COLOR_THEMES.emerald).red||COLOR_THEMES.emerald.red,blue:(settings.colors||COLOR_THEMES.emerald).blue||COLOR_THEMES.emerald.blue,orange:(settings.colors||COLOR_THEMES.emerald).orange||COLOR_THEMES.emerald.orange}};}
function applyColors(colors){const root=document.documentElement;const palette={...COLOR_THEMES.emerald,...colors};for(const [key,value] of Object.entries({bg:palette.bg,panel:palette.panel,panel2:palette.panel2,accent:palette.accent,text:palette.text,muted:palette.muted,line:palette.line,green:palette.accent,red:palette.red,blue:palette.blue,orange:palette.orange}))root.style.setProperty(`--${key}`,value);const hex=palette.bg.replace('#','');const r=parseInt(hex.slice(0,2),16)/255,g=parseInt(hex.slice(2,4),16)/255,b=parseInt(hex.slice(4,6),16)/255;const luminance=.2126*r+.7152*g+.0722*b;root.style.colorScheme=luminance>.55?'light':'dark';root.classList.toggle('theme-light',luminance>.55);root.classList.toggle('theme-dark',luminance<=.55);const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=palette.bg;}
function updateThemePreview(colors){const preview=$('themePreview');if(!preview)return;preview.style.setProperty('--preview-bg',colors.bg);preview.style.setProperty('--preview-panel',colors.panel);preview.style.setProperty('--preview-panel2',colors.panel2);preview.style.setProperty('--preview-accent',colors.accent);}
function saveColors(){const preset=$('themePreset').value;settings.themePreset=preset;settings.colors=colorSettingsFromInputs();if(persistSettings()){applyColors(settings.colors);updateThemePreview(settings.colors);renderColorControls(settings.colors);renderThemeGallery();showToast('Apariencia guardada.');}}
function chooseTheme(){const preset=$('themePreset').value;if(preset==='custom'){settings.themePreset='custom';renderThemeGallery();openColorPicker('colorAccent');return;}const colors=COLOR_THEMES[preset]||COLOR_THEMES.emerald;for(const [id,key] of [['colorBg','bg'],['colorPanel','panel'],['colorPanel2','panel2'],['colorAccent','accent'],['colorText','text'],['colorMuted','muted'],['colorLine','line']])$(id).value=colors[key];settings.themePreset=preset;settings.colors={...colors};applyColors(colors);updateThemePreview(colors);renderColorControls(colors);persistSettings();renderThemeGallery();}
// Personalizador cromático: rueda táctil, tonos pastel y paletas armónicas.
let pickerTarget='colorAccent';let pickerHue=150;let pickerSaturation=42;let pickerLightness=76;
function hexToHsl(hex){let value=String(hex||'#86C9A8').replace('#','');if(value.length===3)value=value.split('').map(c=>c+c).join('');let r=parseInt(value.slice(0,2),16)/255,g=parseInt(value.slice(2,4),16)/255,b=parseInt(value.slice(4,6),16)/255;const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;let h=0,s=0,l=(max+min)/2;if(delta){s=delta/(1-Math.abs(2*l-1));switch(max){case r:h=60*(((g-b)/delta)%6);break;case g:h=60*((b-r)/delta+2);break;default:h=60*((r-g)/delta+4);}}if(h<0)h+=360;return{h,s:s*100,l:l*100};}
function hslToHex(h,s,l){s/=100;l/=100;const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;let r=0,g=0,b=0;if(h<60){r=c;g=x;}else if(h<120){r=x;g=c;}else if(h<180){g=c;b=x;}else if(h<240){g=x;b=c;}else if(h<300){r=x;b=c;}else{r=c;b=x;}const to=v=>Math.round((v+m)*255).toString(16).padStart(2,'0');return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();}
function currentPickerHex(){return hslToHex(pickerHue,pickerSaturation,pickerLightness);}
function updatePickerVisual(){const color=currentPickerHex();$('pickerSelectedSwatch').style.background=color;$('pickerSelectedHex').textContent=color;$('pickerHexInput').value=color;$('pickerSaturationValue').textContent=`${Math.round(pickerSaturation)}%`;$('pickerLightnessValue').textContent=`${Math.round(pickerLightness)}%`;$('pickerSaturation').value=pickerSaturation;$('pickerLightness').value=pickerLightness;$('colorWheel').setAttribute('aria-valuenow',String(Math.round(pickerHue)));const rad=(pickerHue-90)*Math.PI/180;const radius=39;const thumb=$('colorWheelThumb');thumb.style.left=`${50+Math.cos(rad)*radius}%`;thumb.style.top=`${50+Math.sin(rad)*radius}%`;thumb.style.background=color;}
function openColorPicker(target='colorAccent'){pickerTarget=target;const current=$(target)?.value||'#86C9A8';const hsl=hexToHsl(current);pickerHue=hsl.h;pickerSaturation=Math.max(18,Math.min(78,hsl.s));pickerLightness=Math.max(48,Math.min(92,hsl.l));$('colorPickerTitle').textContent=target==='colorAccent'?'Elige el tono principal':`Cambiar: ${COLOR_CONTROL_META[target]||'Color'}`;$('colorPickerSubtitle').textContent='Rueda cromática con tonos suaves y controles de claridad.';updatePickerVisual();$('colorPickerModal').classList.remove('hidden');}
function closeColorPicker(){$('colorPickerModal').classList.add('hidden');}
function setPickerFromHex(hex){if(!/^#[0-9a-fA-F]{6}$/.test(hex))return;const hsl=hexToHsl(hex);pickerHue=hsl.h;pickerSaturation=Math.max(12,Math.min(78,hsl.s));pickerLightness=Math.max(48,Math.min(92,hsl.l));updatePickerVisual();}
function pickerPointer(event){const wheel=$('colorWheel'),rect=wheel.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;const dx=event.clientX-cx,dy=event.clientY-cy;let angle=Math.atan2(dy,dx)*180/Math.PI+90;if(angle<0)angle+=360;pickerHue=angle;updatePickerVisual();}
function pastelPaletteFromColor(hex){const {h}=hexToHsl(hex);const H=(v)=>((v%360)+360)%360;return{bg:hslToHex(H(h),24,97),panel:'#FFFFFF',panel2:hslToHex(H(h),28,94),accent:hslToHex(H(h),48,72),text:hslToHex(H(h),18,22),muted:hslToHex(H(h),10,47),line:hslToHex(H(h),22,88),red:hslToHex(4,43,72),blue:hslToHex(H(h+185),44,73),orange:hslToHex(H(h+38),45,74)};}
function previewCustomColors(colors){for(const [id,key] of [['colorBg','bg'],['colorPanel','panel'],['colorPanel2','panel2'],['colorAccent','accent'],['colorText','text'],['colorMuted','muted'],['colorLine','line']])$(id).value=colors[key];settings.themePreset='custom';settings.colors={...(settings.colors||COLOR_THEMES.emerald),...colors};$('themePreset').value='custom';applyColors(colors);updateThemePreview(colors);renderColorControls(colors);renderThemeGallery();}
function applyPickedColor(){const color=currentPickerHex();$(pickerTarget).value=color;const colors=colorSettingsFromInputs();settings.themePreset='custom';$('themePreset').value='custom';applyColors(colors);updateThemePreview(colors);renderColorControls(colors);renderThemeGallery();closeColorPicker();showToast(`${COLOR_CONTROL_META[pickerTarget]||'Color'} actualizado. Pulsa «Aplicar colores» para guardarlo.`);}
function applyHarmonizedPalette(){const colors=pastelPaletteFromColor(currentPickerHex());previewCustomColors(colors);closeColorPicker();showToast('Paleta pastel armonizada creada. Pulsa «Aplicar colores» para guardarla.');}
function bindColorPicker(){document.querySelectorAll('[data-color-target]').forEach(button=>button.addEventListener('click',()=>openColorPicker(button.dataset.colorTarget)));$('launchAccentPicker').addEventListener('click',()=>openColorPicker('colorAccent'));$('closeColorPicker').addEventListener('click',closeColorPicker);$('cancelColorPicker').addEventListener('click',closeColorPicker);$('applyColorPicker').addEventListener('click',applyPickedColor);$('applyHarmonizedPalette').addEventListener('click',applyHarmonizedPalette);$('colorPickerModal').addEventListener('click',event=>{if(event.target===$('colorPickerModal'))closeColorPicker();});$('colorWheel').addEventListener('pointerdown',event=>{event.preventDefault();$('colorWheel').setPointerCapture?.(event.pointerId);pickerPointer(event);});$('colorWheel').addEventListener('pointermove',event=>{if(event.buttons||event.pressure>0)pickerPointer(event);});$('pickerSaturation').addEventListener('input',event=>{pickerSaturation=Number(event.target.value);updatePickerVisual();});$('pickerLightness').addEventListener('input',event=>{pickerLightness=Number(event.target.value);updatePickerVisual();});$('pickerHexInput').addEventListener('change',event=>setPickerFromHex(event.target.value.trim()));$('pickerPastelSwatches').querySelectorAll('[data-picker-pastel]').forEach(button=>button.addEventListener('click',()=>setPickerFromHex(button.dataset.pickerPastel)));$('colorWheel').addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();pickerHue=(pickerHue+(event.key==='ArrowRight'||event.key==='ArrowUp'?5:-5)+360)%360;updatePickerVisual();});}

function editMovement(id){const m=movements.find(x=>x.id===id);if(!m)return;$('entryForm').reset();$('editingId').value=m.id;$('entryType').value=normalizeMovementType(m.type);$('entryTypeSelect').value=normalizeMovementType(m.type);$('formTitle').textContent='Editar movimiento';$('saveMovementBtn').textContent='Guardar cambios';$('debtNote').classList.toggle('hidden',m.type!=='debt');const options=[...new Set([...categoryOptionsForType(m.type),m.category||'Otros'])];$('category').innerHTML=options.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');$('description').value=m.description;$('value').value=formatMoneyInput(m.value);$('category').value=m.category||options[0];$('date').value=m.date;$('notes').value=m.notes||'';setMovementModalVisible(true);}

function renderAll(){renderDashboard();renderBudget();renderHistory();}

function openForm(type){
  $('entryForm').reset();$('editingId').value='';$('saveMovementBtn').textContent='Guardar movimiento';$('entryType').value=type;$('entryTypeSelect').value=type;$('date').value=localToday();$('formTitle').textContent={income:'Registrar ingreso',expense:'Registrar gasto',saving:'Registrar ahorro',debt:'Registrar deuda'}[type]||'Nuevo movimiento';
  $('debtNote').classList.toggle('hidden',type!=='debt');
  const options=categoryOptionsForType(type);
  $('category').innerHTML=options.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
  setMovementModalVisible(true);if(window.matchMedia('(min-width:650px)').matches)setTimeout(()=>$('description').focus(),80);
}
function saveMovement(event){
  event.preventDefault();const type=normalizeMovementType($('entryTypeSelect').value);$('entryType').value=type;const editingId=$('editingId').value;const existing=editingId?movements.find(m=>m.id===editingId):null;
  const item={id:existing?.id||(globalThis.crypto?.randomUUID?crypto.randomUUID():`move-${Date.now()}-${Math.random().toString(16).slice(2)}`),type,description:$('description').value.trim(),value:parseMoney($('value').value),category:$('category').value,date:$('date').value,notes:$('notes').value.trim(),created:existing?.created||Date.now(),updated:Date.now()};
  if(!item.description||!item.date||!Number.isFinite(item.value)||item.value<=0){showToast('Revisa la descripción, la fecha y el valor del movimiento.','warning',4200);return;}
  const affectedBudgetKeys=new Set();if(existing&&existing.type==='expense')affectedBudgetKeys.add(`${monthFromDate(existing.date)}|${existing.category}`);if(item.type==='expense')affectedBudgetKeys.add(`${monthFromDate(item.date)}|${item.category}`);const beforeBudgetSpend={};for(const key of affectedBudgetKeys){const [month,category]=key.split('|');beforeBudgetSpend[key]=expenseByCategory(month,category);}
  if(existing){movements=movements.map(m=>m.id===editingId?item:m);}else movements.push(item);
  if(Number(settings.initialBalance)===0 && monthFromDate(item.date)<(settings.startMonth||monthFromDate(item.date))){settings.startMonth=monthFromDate(item.date);persistSettings();}
  if(persistMovements()){setMovementModalVisible(false);$('editingId').value='';$('saveMovementBtn').textContent='Guardar movimiento';setSelectedMonth(monthFromDate(item.date));changeTab('home');checkBudgetThresholds(beforeBudgetSpend,affectedBudgetKeys);if(type==='debt'){const current=ledger(monthFromDate(item.date));showToast(`Deuda registrada: ${fmtMoney(item.value)}. No reduce tu saldo disponible (${fmtMoney(current.closing)}). Deuda pendiente: ${fmtMoney(current.outstandingDebt)}.`,'success',6500);}else if(isDebtPayment(item)){const current=ledger(monthFromDate(item.date));showToast(`Abono de deuda registrado: ${fmtMoney(item.value)}. Saldo disponible: ${fmtMoney(current.closing)}. Deuda pendiente: ${fmtMoney(current.outstandingDebt)}.`,'success',6500);}else{showToast(existing?'Cambios del movimiento guardados.':'Movimiento registrado correctamente.');}}
}
function checkBudgetThresholds(beforeSpend,keys){for(const key of keys){const [month,category]=key.split('|');const limit=Number(budgets[month]?.[category])||0;if(limit<=0)continue;const previous=Number(beforeSpend[key])||0;const current=expenseByCategory(month,category);const oldPct=previous/limit*100;const newPct=current/limit*100;if(newPct>=100&&oldPct<100){const body=`${category}: llevas ${fmtMoney(current)} de ${fmtMoney(limit)}. Has superado el límite de ${monthText(month)}.`;showToast(body,'error',6000);notifyDevice('Límite de presupuesto superado',body,Math.floor(Date.now()/1000));}else if(newPct>=80&&oldPct<80){const body=`${category}: llevas ${Math.round(newPct)}% del límite (${fmtMoney(current)} de ${fmtMoney(limit)}).`;showToast(body,'warning',6000);notifyDevice('Estás cerca de tu límite',body,Math.floor(Date.now()/1000));}}}


function changeTab(tab){document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));$(`${tab}View`).classList.add('active');document.querySelectorAll('nav [data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));if(tab==='settings')renderSettings();}

function pdfSafeText(value){
  const map={
    '€':0x80,'‚':0x82,'ƒ':0x83,'„':0x84,'…':0x85,'†':0x86,'‡':0x87,'ˆ':0x88,'‰':0x89,'Š':0x8a,'‹':0x8b,'Œ':0x8c,'Ž':0x8e,
    '‘':0x91,'’':0x92,'“':0x93,'”':0x94,'•':0x95,'–':0x96,'—':0x97,'˜':0x98,'™':0x99,'−':0x2D,'š':0x9a,'›':0x9b,'œ':0x9c,'ž':0x9e,'Ÿ':0x9f
  };
  let out='';for(const ch of String(value??'')){let n=ch.codePointAt(0);if(n>255)n=map[ch]??63;out+=n.toString(16).padStart(2,'0');}return `<${out.toUpperCase()}>`;
}
function pdfColor(hex){const h=String(hex).replace('#','');const n=parseInt(h,16)||0;return[(n>>16)&255,(n>>8)&255,n&255].map(v=>(v/255).toFixed(3)).join(' ');}
function pdfText(x,y,text,size=9,color='#26372e',bold=false){return `BT /${bold?'F2':'F1'} ${size} Tf ${pdfColor(color)} rg 1 0 0 1 ${x.toFixed(2)} ${(842-y).toFixed(2)} Tm ${pdfSafeText(text)} Tj ET\n`;}
function pdfRect(x,y,w,h,color){return `${pdfColor(color)} rg ${x} ${842-y-h} ${w} ${h} re f\n`;}
function pdfLine(x1,y1,x2,y2,color='#DDE7E1',width=.6){return `${pdfColor(color)} RG ${width} w ${x1} ${842-y1} m ${x2} ${842-y2} l S\n`;}
function pdfWrap(value,maxChars){const words=String(value??'').split(/\s+/);const lines=[];let line='';for(const word of words){const candidate=line?line+' '+word:word;if(candidate.length>maxChars&&line){lines.push(line);line=word;}else line=candidate;}if(line)lines.push(line);return lines.length?lines:[''];}
function makePdfDocument(month,t){
  const list=[...t.list].sort((a,b)=>a.date.localeCompare(b.date)||a.created-b.created);
  const cumulative=cumulativeSavings(month);
  const W=595,H=842,margin=34,tableX=margin,col=[50,132,52,88,94,107];
  const colors={dark:'#12251D',green:'#28764F',mint:'#E5F4EB',muted:'#697B71',red:'#B14C4C',line:'#DEE7E1',white:'#FFFFFF',ink:'#27372E',pale:'#F6F9F7',blue:'#376F9F'};
  const money=n=>'$ '+new Intl.NumberFormat('es-CO',{maximumFractionDigits:0}).format(Math.round(Number(n)||0));
  let pages=[],commands='',y=0,running=t.opening;
  function header(first){
    let c=pdfRect(0,0,W,first?83:58,colors.dark);
    c+=pdfText(margin,31,'MI FINANZAS',first?20:15,colors.white,true);
    c+=pdfText(margin,49,'ESTADO DE CUENTA PERSONAL',8,'#C8DCCF',false);
    c+=pdfText(margin,68,`Periodo: ${monthText(month)}`,8,colors.white,false);
    if(first)c+=pdfText(W-155,68,`Generado: ${fmtDate(localToday())}`,7,'#C8DCCF',false);
    return c;
  }
  function startPage(first){commands=header(first);y=first?101:75;if(first){
      const cards=[['SALDO ANTERIOR',t.opening],['INGRESOS DEL MES',t.income],['GASTOS DEL MES',t.expense],['AHORRO DEL MES',t.saving],['AHORRO ACUMULADO',cumulative],['SALDO FINAL',t.closing]];
      const gap=8,cw=(W-2*margin-2*gap)/3,ch=43;
      cards.forEach((item,i)=>{const row=Math.floor(i/3),colIndex=i%3,x=margin+colIndex*(cw+gap),cy=101+row*(ch+8);commands+=pdfRect(x,cy,cw,ch,i===5?colors.mint:colors.pale);commands+=pdfText(x+8,cy+14,item[0],6.5,colors.muted,true);commands+=pdfText(x+8,cy+31,money(item[1]),10,i===5?(t.closing<0?colors.red:colors.green):colors.ink,true);});
      y=205;
    }
    commands+=pdfText(tableX,y+1,'DETALLE DE MOVIMIENTOS',9,colors.ink,true);y+=13;
    commands+=pdfRect(tableX,y,W-2*margin,22,colors.green);
    const heads=['Fecha','Descripción','Tipo','Categoría','Valor (COP)','Saldo (COP)'];let xx=tableX;
    heads.forEach((h,i)=>{commands+=pdfText(xx+5,y+14,h,6.5,colors.white,true);xx+=col[i];});
    y+=22;
  }
  startPage(true);
  const rows=list.length?list:[null];
  rows.forEach((m,index)=>{
    let values;
    if(!m){values=['—','Sin movimientos registrados para este periodo','—','—','—',money(t.closing)];}
    else{
      const normalizedType=normalizeMovementType(m.type);running+=movementEffect(m);
      const sign=(normalizedType==='income'||normalizedType==='debt')?'+':'−';
      values=[fmtDate(m.date),m.description,TYPE_LABELS[normalizeMovementType(m.type)]||m.type,m.category||'Sin categoría',`${sign} ${money(m.value)}`,money(running)];
    }
    const wrapped=values.map((v,i)=>pdfWrap(v,Math.max(8,Math.floor((col[i]-10)/(i===1||i===3?4.4:4.2)))));
    const lineCount=Math.max(...wrapped.map(a=>a.length));const rh=Math.max(25,10+lineCount*9);
    if(y+rh>H-65){pages.push(commands);startPage(false);}
    if(index%2===1)commands+=pdfRect(tableX,y,W-2*margin,rh,'#F7FAF8');
    let xx=tableX;
    wrapped.forEach((lines,i)=>{lines.slice(0,3).forEach((line,j)=>{let color=colors.ink;if(i===4&&m){color=normalizeMovementType(m.type)==='income'?colors.green:(['expense','saving'].includes(normalizeMovementType(m.type))?colors.red:colors.muted);}commands+=pdfText(xx+5,y+12+j*9,line,6.4,color,i===4||i===5);});xx+=col[i];});
    commands+=pdfLine(tableX,y+rh,W-margin,y+rh,colors.line,.35);y+=rh;
  });
  if(y>H-125){pages.push(commands);startPage(false);}
  y+=18;commands+=pdfText(margin,y,'RESUMEN DE CIERRE',10,colors.ink,true);y+=16;
  const summary=[`Saldo anterior: ${money(t.opening)}`,`Ingresos del mes: ${money(t.income)}`,`Gastos del mes: ${money(t.expense)}`,`Ahorro separado este mes: ${money(t.saving)}`,`Deudas nuevas registradas este mes: ${money(t.debt)}`,`Abonos a deuda este mes: ${money(t.debtPayments)}`,`Deuda pendiente total al cierre: ${money(t.outstandingDebt)}`,`Ahorro acumulado hasta este mes: ${money(cumulative)}`,`Saldo que pasa al siguiente mes: ${money(t.closing)}`];
  summary.forEach((line,i)=>{commands+=pdfText(margin,y+i*13,line,8,i===6?colors.green:colors.muted,i===6);});
  pages.push(commands);
  // Construye un PDF 1.4 válido con fuentes estándar; no depende de CDN ni de conexión.
  const objects=[];const add=o=>(objects.push(o),objects.length);
  const catalogId=add('');const pagesId=add('');const font1=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');const font2=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const pageIds=[];
  for(const pageContent of pages){const stream=pageContent;const contentId=add(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);const pageId=add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${font1} 0 R /F2 ${font2} 0 R >> >> /Contents ${contentId} 0 R >>`);pageIds.push(pageId);}
  objects[catalogId-1]=`<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId-1]=`<< /Type /Pages /Kids [${pageIds.map(id=>`${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
  let pdf='%PDF-1.4\n';const offsets=[0];
  objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${obj}\nendobj\n`;});
  const xref=pdf.length;pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;
  for(let i=1;i<offsets.length;i++)pdf+=`${String(offsets[i]).padStart(10,'0')} 00000 n \n`;
  pdf+=`trailer\n<< /Size ${objects.length+1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf],{type:'application/pdf'});
}
async function waitForNativeBridge(){
  if(window.MiFinanzasNativeReady&&typeof window.MiFinanzasNativeReady.then==='function'){
    try{await window.MiFinanzasNativeReady;}catch(error){console.warn('Puente nativo no disponible:',error);}
  }
  return window.MiFinanzasNative||null;
}
async function blobToBase64(blob){
  const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';
  for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  return btoa(binary);
}
async function deliverFile(blob,filename,mime,label){
  const native=await waitForNativeBridge();
  if(native?.saveAndShareFile){
    const base64=await blobToBase64(blob);
    const result=await native.saveAndShareFile(base64,filename,mime,label);
    const where=result?.location||'Documentos/Mi Finanzas';
    showToast(`${label} guardado en ${where}: ${filename}`,'success',6500);
    return result;
  }
  const nativeRuntime=!!(window.Capacitor&&typeof window.Capacitor.isNativePlatform==='function'&&window.Capacitor.isNativePlatform());
  if(nativeRuntime)throw new Error('No se pudo iniciar el módulo de archivos de Android. Ejecuta npx cap sync android y vuelve a compilar el APK.');
  downloadBlob(blob,filename);
  showToast(`Descarga iniciada: ${filename}. Revisa Descargas.`,'success',6500);
  return {location:'Descargas del navegador'};
}
async function buildPdf(){
  try{
    const t=ledger(selectedMonth);const blob=makePdfDocument(selectedMonth,t);const filename=`Mi_Finanzas_Extracto_${selectedMonth}.pdf`;
    if(!blob||blob.size<100)throw new Error('El documento PDF quedó vacío.');
    await deliverFile(blob,filename,'application/pdf','PDF');
  }catch(error){console.error('Error generando el extracto PDF:',error);showToast(`No se pudo generar el PDF: ${error.message||error}`,'error',7000);}
}
function excelSerialFromIso(iso){
  if(!iso)return '';
  const [y,m,d]=String(iso).slice(0,10).split('-').map(Number);
  if(!y||!m||!d)return '';
  return Math.floor(Date.UTC(y,m-1,d)/86400000)+25569;
}
const XLS_MAIN_NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const XLS_REL_NS='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG_REL_NS='http://schemas.openxmlformats.org/package/2006/relationships';
function xmlParse(bytes,path){
  const source=new TextDecoder('utf-8').decode(bytes);
  const doc=new DOMParser().parseFromString(source,'application/xml');
  if(doc.getElementsByTagName('parsererror').length)throw new Error(`La plantilla Excel tiene XML inválido en ${path}.`);
  return doc;
}
function xmlBytes(doc){return new TextEncoder().encode(new XMLSerializer().serializeToString(doc));}
function elementChildren(node){return Array.from(node?.children||[]);}
function sheetPathMap(files){
  const wb=xmlParse(files['xl/workbook.xml'],'xl/workbook.xml');
  const rels=xmlParse(files['xl/_rels/workbook.xml.rels'],'xl/_rels/workbook.xml.rels');
  const relationMap=new Map(elementChildren(rels.documentElement).map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
  const result={};
  const sheets=wb.getElementsByTagNameNS(XLS_MAIN_NS,'sheet');
  for(const sh of Array.from(sheets)){
    const id=sh.getAttributeNS(XLS_REL_NS,'id')||sh.getAttribute('r:id');
    const target=relationMap.get(id);if(!target)continue;
    const clean=target.replace(/^\/+/, '');
    result[sh.getAttribute('name')]=clean.startsWith('xl/')?clean:`xl/${clean.replace(/^\.\//,'')}`;
  }
  return {result,workbookDoc:wb};
}
function columnNumber(address){let letters=String(address).match(/^[A-Z]+/i)?.[0]?.toUpperCase()||'A';let number=0;for(const c of letters)number=number*26+c.charCodeAt(0)-64;return number;}
function clearCellContent(cell){while(cell.firstChild)cell.removeChild(cell.firstChild);cell.removeAttribute('t');}
function getSheetData(doc){let data=doc.getElementsByTagNameNS(XLS_MAIN_NS,'sheetData')[0];if(!data){data=doc.createElementNS(XLS_MAIN_NS,'sheetData');doc.documentElement.appendChild(data);}return data;}
function getOrCreateRow(doc,rowNumber,styleRowNumber=2){
  const data=getSheetData(doc);let rows=elementChildren(data);let row=rows.find(el=>el.localName==='row'&&Number(el.getAttribute('r'))===rowNumber);
  if(row)return row;
  const template=rows.find(el=>el.localName==='row'&&Number(el.getAttribute('r'))===styleRowNumber);
  if(template){row=template.cloneNode(true);row.setAttribute('r',String(rowNumber));for(const cell of elementChildren(row).filter(el=>el.localName==='c')){const ref=cell.getAttribute('r')||'';const col=ref.match(/^[A-Z]+/i)?.[0]||'A';cell.setAttribute('r',`${col}${rowNumber}`);clearCellContent(cell);}}
  else{row=doc.createElementNS(XLS_MAIN_NS,'row');row.setAttribute('r',String(rowNumber));}
  const next=rows.find(el=>el.localName==='row'&&Number(el.getAttribute('r'))>rowNumber);
  if(next)data.insertBefore(row,next);else data.appendChild(row);
  return row;
}
function getOrCreateCell(doc,row,rowNumber,column,styleRowNumber=2){
  const colMatch=String(column).toUpperCase();let cell=elementChildren(row).find(el=>el.localName==='c'&&el.getAttribute('r')===`${colMatch}${rowNumber}`);
  if(cell)return cell;
  const styleRow=getOrCreateRow(doc,styleRowNumber,styleRowNumber);
  const styleCell=elementChildren(styleRow).find(el=>el.localName==='c'&&(el.getAttribute('r')||'').match(/^[A-Z]+/i)?.[0]===colMatch);
  cell=styleCell?styleCell.cloneNode(true):doc.createElementNS(XLS_MAIN_NS,'c');
  cell.setAttribute('r',`${colMatch}${rowNumber}`);clearCellContent(cell);
  const numeric=columnNumber(colMatch);const next=elementChildren(row).find(el=>el.localName==='c'&&columnNumber(el.getAttribute('r'))>numeric);
  if(next)row.insertBefore(cell,next);else row.appendChild(cell);
  return cell;
}
function writeXmlCell(doc,rowNumber,column,value,options={}){
  const row=getOrCreateRow(doc,rowNumber,options.styleRow||2);
  const cell=getOrCreateCell(doc,row,rowNumber,column,options.styleRow||2);
  clearCellContent(cell);
  if(options.formula){
    if(options.resultType==='string')cell.setAttribute('t','str');
    const f=doc.createElementNS(XLS_MAIN_NS,'f');f.textContent=String(options.formula).replace(/^=/,'');cell.appendChild(f);
    const v=doc.createElementNS(XLS_MAIN_NS,'v');v.textContent='';cell.appendChild(v);
  }else if(typeof value==='string'){
    if(value!==''){
      cell.setAttribute('t','inlineStr');
      const inline=doc.createElementNS(XLS_MAIN_NS,'is');const t=doc.createElementNS(XLS_MAIN_NS,'t');
      if(/^\s|\s$/.test(value))t.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');
      t.textContent=value;inline.appendChild(t);cell.appendChild(inline);
    }
  }else if(value!==null&&value!==undefined&&value!==''){
    const v=doc.createElementNS(XLS_MAIN_NS,'v');v.textContent=String(value);cell.appendChild(v);
    if(options.numberFormat)cell.setAttribute('s',cell.getAttribute('s')||'');
  }
  return cell;
}
function clearWorksheetRows(doc,startRow,endRow,columns){
  for(let row=startRow;row<=endRow;row++)for(const col of columns)writeXmlCell(doc,row,col,'',{styleRow:2});
}
function updateDimension(doc,lastCell){const dim=doc.getElementsByTagNameNS(XLS_MAIN_NS,'dimension')[0];if(dim)dim.setAttribute('ref',`A1:${lastCell}`);}
function dateCriteriaFormula(type,rangeEnd,startFormula,endFormula){return `SUMIFS(Movimientos!$F$2:$F$${rangeEnd},Movimientos!$C$2:$C$${rangeEnd},"${type}",Movimientos!$B$2:$B$${rangeEnd},">="&${startFormula},Movimientos!$B$2:$B$${rangeEnd},"<"&${endFormula})`;}
function setTableRef(files,tablePath,lastCell){if(!files[tablePath])return;const doc=xmlParse(files[tablePath],tablePath);const table=doc.documentElement;table.setAttribute('ref',lastCell);const auto=doc.getElementsByTagNameNS(XLS_MAIN_NS,'autoFilter')[0];if(auto)auto.setAttribute('ref',lastCell);files[tablePath]=xmlBytes(doc);}
async function buildExcelWorkbook(){
  if(!window.MiFinanzasZip?.unzip||!window.MiFinanzasZip?.zip)throw new Error('No se cargó el módulo local para crear el Excel. Vuelve a abrir la aplicación o comprueba que xlsx-zip.js esté en la carpeta www.');
  const data=window.MI_FINANZAS_TEMPLATE_BASE64;if(!data)throw new Error('No se encontró la plantilla profesional de Excel dentro de la aplicación.');
  const binary=atob(data);const templateBytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)templateBytes[i]=binary.charCodeAt(i);
  const files=await window.MiFinanzasZip.unzip(templateBytes);
  const mapped=sheetPathMap(files);const paths=mapped.result;
  const required=['Dashboard','Movimientos','Presupuestos','Metas de ahorro','Deudas','Tendencia mensual','Listas'];
  for(const name of required)if(!paths[name]||!files[paths[name]])throw new Error(`La plantilla no contiene la hoja “${name}”.`);
  const docs={};for(const name of required)docs[name]=xmlParse(files[paths[name]],paths[name]);
  const month=selectedMonth,[year,monthNumber]=month.split('-').map(Number),nextMonth=monthNumber===12?1:monthNumber+1,nextYear=monthNumber===12?year+1:year;
  const startFormula=`DATE(${year},${monthNumber},1)`,endFormula=`DATE(${nextYear},${nextMonth},1)`;
  const ordered=[...movements].sort((a,b)=>String(a.date).localeCompare(String(b.date))||Number(a.created||0)-Number(b.created||0));
  const rangeEnd=Math.max(1001,ordered.length+1);

  // Movimientos: exporta el historial completo y conserva los estilos y filtros de la plantilla.
  const wsM=docs['Movimientos'];clearWorksheetRows(wsM,2,Math.max(1001,ordered.length+1),['A','B','C','D','E','F','G']);
  ordered.forEach((m,i)=>{const r=i+2;writeXmlCell(wsM,r,'A',String(m.id||''));writeXmlCell(wsM,r,'B',excelSerialFromIso(m.date),{numberFormat:'date'});writeXmlCell(wsM,r,'C',normalizeMovementType(m.type));writeXmlCell(wsM,r,'D',String(m.description||''));writeXmlCell(wsM,r,'E',String(m.category||''));writeXmlCell(wsM,r,'F',Math.abs(Number(m.value)||0));writeXmlCell(wsM,r,'G',String(m.notes||''));});
  updateDimension(wsM,`G${Math.max(1001,ordered.length+1)}`);files[paths['Movimientos']]=xmlBytes(wsM);setTableRef(files,'xl/tables/table1.xml',`A1:G${Math.max(1001,ordered.length+1)}`);

  // Dashboard del periodo seleccionado: incluye deudas en el balance final.
  const wsD=docs['Dashboard'];writeXmlCell(wsD,3,'A',`Tu panorama financiero · Periodo exportado: ${monthText(month)} · Valores en COP`);
  writeXmlCell(wsD,6,'A','',{formula:dateCriteriaFormula('income',rangeEnd,startFormula,endFormula)});
  writeXmlCell(wsD,6,'D','',{formula:dateCriteriaFormula('expense',rangeEnd,startFormula,endFormula)});
  writeXmlCell(wsD,6,'G','',{formula:dateCriteriaFormula('saving',rangeEnd,startFormula,endFormula)});
  writeXmlCell(wsD,6,'J','',{formula:`MAX(0,SUMIFS(Movimientos!$F$2:$F$${rangeEnd},Movimientos!$C$2:$C$${rangeEnd},\"debt\",Movimientos!$B$2:$B$${rangeEnd},\"<\"&${endFormula})-SUMIFS(Movimientos!$F$2:$F$${rangeEnd},Movimientos!$C$2:$C$${rangeEnd},\"expense\",Movimientos!$E$2:$E$${rangeEnd},\"Pago de deuda\",Movimientos!$B$2:$B$${rangeEnd},\"<\"&${endFormula}))`});
  writeXmlCell(wsD,10,'A','',{formula:'A6-D6-G6'});
  files[paths['Dashboard']]=xmlBytes(wsD);

  // Presupuestos del mes consultado por el usuario.
  const wsB=docs['Presupuestos'];const budgetRows=Math.max(12,CATEGORIES.length);
  clearWorksheetRows(wsB,2,Math.max(13,budgetRows+1),['A','B','C','D','E','F']);
  CATEGORIES.forEach((category,i)=>{const r=i+2;const limit=Number(budgets[month]?.[category])||0;writeXmlCell(wsB,r,'A',String(category));writeXmlCell(wsB,r,'B',limit);writeXmlCell(wsB,r,'C','',{formula:`IF(A${r}="","",SUMIFS(Movimientos!$F$2:$F$${rangeEnd},Movimientos!$E$2:$E$${rangeEnd},A${r},Movimientos!$C$2:$C$${rangeEnd},"expense",Movimientos!$B$2:$B$${rangeEnd},">="&${startFormula},Movimientos!$B$2:$B$${rangeEnd},"<"&${endFormula}))`});writeXmlCell(wsB,r,'D','',{formula:`IF(OR(A${r}="",B${r}=""),"",B${r}-C${r})`});writeXmlCell(wsB,r,'E','',{formula:`IFERROR(C${r}/B${r},0)`});writeXmlCell(wsB,r,'F','',{formula:`IF(A${r}="","",IF(B${r}="","Define un límite",IF(E${r}>=1,"Presupuesto superado",IF(E${r}>=0.8,"Cerca del límite","Bajo control"))))`,resultType:'string'});});
  updateDimension(wsB,`F${budgetRows+1}`);files[paths['Presupuestos']]=xmlBytes(wsB);setTableRef(files,'xl/tables/table2.xml',`A1:F${budgetRows+1}`);

  // Metas de ahorro: agrupa por nombre/categoría de los aportes registrados.
  const wsG=docs['Metas de ahorro'];const savingCategories=[...new Set(ordered.filter(m=>normalizeMovementType(m.type)==='saving').map(m=>String(m.category||'Ahorro')))].sort((a,b)=>a.localeCompare(b,'es'));
  clearWorksheetRows(wsG,2,Math.max(31,savingCategories.length+1),['A','B','C','D','E','F']);
  savingCategories.forEach((category,i)=>{const r=i+2;writeXmlCell(wsG,r,'A',category);writeXmlCell(wsG,r,'C','',{formula:`SUMIFS(Movimientos!$F$2:$F$${rangeEnd},Movimientos!$E$2:$E$${rangeEnd},A${r},Movimientos!$C$2:$C$${rangeEnd},"saving")`});writeXmlCell(wsG,r,'D','',{formula:`IF(B${r}="","",MAX(0,B${r}-C${r}))`});writeXmlCell(wsG,r,'E','',{formula:`IFERROR(C${r}/B${r},0)`});});
  updateDimension(wsG,`F${Math.max(31,savingCategories.length+1)}`);files[paths['Metas de ahorro']]=xmlBytes(wsG);setTableRef(files,'xl/tables/table3.xml',`A1:F${Math.max(31,savingCategories.length+1)}`);

  // Deudas registradas; el libro las muestra como movimientos de obligación, no como amortización.
  const wsDebt=docs['Deudas'];const debts=ordered.filter(m=>normalizeMovementType(m.type)==='debt');
  clearWorksheetRows(wsDebt,2,Math.max(51,debts.length+1),['A','B','C','D','E','F','G','H']);
  debts.forEach((m,i)=>{const r=i+2;const amount=Math.abs(Number(m.value)||0);writeXmlCell(wsDebt,r,'A',String(m.description||'Deuda registrada'));writeXmlCell(wsDebt,r,'B',String(m.category||'Otra deuda'));writeXmlCell(wsDebt,r,'C',amount);writeXmlCell(wsDebt,r,'D',amount);writeXmlCell(wsDebt,r,'G',excelSerialFromIso(m.date));writeXmlCell(wsDebt,r,'H','Registrada en Mi Finanzas');});
  updateDimension(wsDebt,`H${Math.max(51,debts.length+1)}`);files[paths['Deudas']]=xmlBytes(wsDebt);setTableRef(files,'xl/tables/table4.xml',`A1:H${Math.max(51,debts.length+1)}`);

  // Tendencia mensual del año del periodo seleccionado; mantiene el gráfico original de la plantilla.
  const wsT=docs['Tendencia mensual'];
  const headerF=elementChildren(getOrCreateRow(wsT,1,1)).find(el=>el.localName==='c'&&el.getAttribute('r')==='F1');
  writeXmlCell(wsT,1,'F','Deudas COP',{styleRow:1});
  for(let i=0;i<12;i++){const r=i+2;const serial=Math.floor(Date.UTC(year,i,1)/86400000)+25569;writeXmlCell(wsT,r,'A','',{formula:`TEXT(E${r},"mmm")`,resultType:'string'});writeXmlCell(wsT,r,'B','',{formula:`SUMIFS(Movimientos!$F$2:$F$${rangeEnd},Movimientos!$C$2:$C$${rangeEnd},"income",Movimientos!$B$2:$B$${rangeEnd},">="&E${r},Movimientos!$B$2:$B$${rangeEnd},"<"&EDATE(E${r},1))`});writeXmlCell(wsT,r,'C','',{formula:`SUMIFS(Movimientos!$F$2:$F$${rangeEnd},Movimientos!$C$2:$C$${rangeEnd},"expense",Movimientos!$B$2:$B$${rangeEnd},">="&E${r},Movimientos!$B$2:$B$${rangeEnd},"<"&EDATE(E${r},1))`});writeXmlCell(wsT,r,'D','',{formula:`SUMIFS(Movimientos!$F$2:$F$${rangeEnd},Movimientos!$C$2:$C$${rangeEnd},"saving",Movimientos!$B$2:$B$${rangeEnd},">="&E${r},Movimientos!$B$2:$B$${rangeEnd},"<"&EDATE(E${r},1))`});writeXmlCell(wsT,r,'E',serial);writeXmlCell(wsT,r,'F','',{formula:`SUMIFS(Movimientos!$F$2:$F$${rangeEnd},Movimientos!$C$2:$C$${rangeEnd},"debt",Movimientos!$B$2:$B$${rangeEnd},">="&E${r},Movimientos!$B$2:$B$${rangeEnd},"<"&EDATE(E${r},1))`});}
  updateDimension(wsT,'F13');files[paths['Tendencia mensual']]=xmlBytes(wsT);

  const wsL=docs['Listas'];['income','expense','saving','debt'].forEach((type,i)=>writeXmlCell(wsL,i+2,'A',type));
  clearWorksheetRows(wsL,2,Math.max(15,CATEGORIES.length+1),['B']);
  CATEGORIES.forEach((category,i)=>writeXmlCell(wsL,i+2,'B',category));
  files[paths['Listas']]=xmlBytes(wsL);

  // Fuerza a Excel/LibreOffice a recalcular las fórmulas al abrir el libro.
  const calc=mapped.workbookDoc.getElementsByTagNameNS(XLS_MAIN_NS,'calcPr')[0]||mapped.workbookDoc.createElementNS(XLS_MAIN_NS,'calcPr');
  calc.setAttribute('calcMode','auto');calc.setAttribute('fullCalcOnLoad','1');calc.setAttribute('forceFullCalc','1');
  if(!calc.parentNode)mapped.workbookDoc.documentElement.appendChild(calc);
  files['xl/workbook.xml']=xmlBytes(mapped.workbookDoc);
  return window.MiFinanzasZip.zip(files);
}
async function buildExcel(){
  try{
    showToast('Preparando el Excel con tu plantilla profesional…','warning',3000);
    const data=await buildExcelWorkbook();
    const blob=new Blob([data],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    if(blob.size<5000)throw new Error('El archivo Excel generado está incompleto.');
    const filename=`Mi_Finanzas_Informe_${selectedMonth}.xlsx`;
    await deliverFile(blob,filename,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Excel');
  }catch(error){console.error('Error generando Excel:',error);showToast(`No se pudo generar el Excel: ${error.message||error}`,'error',7500);}
}
function openExportChooser(){$('exportChooserModal').classList.remove('hidden');}
function closeExportChooser(){$('exportChooserModal').classList.add('hidden');}

function downloadBlob(blob,filename){
  const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;a.rel='noopener';a.style.display='none';document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),120000);
}


// Eventos de navegación y meses.
document.querySelectorAll('[data-type]').forEach(button=>button.addEventListener('click',()=>openForm(button.dataset.type)));
document.querySelectorAll('nav [data-tab]').forEach(button=>button.addEventListener('click',()=>changeTab(button.dataset.tab)));
document.querySelectorAll('[data-goto]').forEach(button=>button.addEventListener('click',()=>{changeTab(button.dataset.goto);document.querySelectorAll('nav [data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===button.dataset.goto));}));
['dashboardMonth','budgetMonth','historyMonth'].forEach(id=>$(id).addEventListener('change',event=>setSelectedMonth(event.target.value)));
$('historyFilter').addEventListener('change',renderHistory);
if($('saveBudgets'))$('saveBudgets').addEventListener('click',saveMonthlyBudgets);
$('saveSettingsBudgets').addEventListener('click',saveSettingsBudgets);
$('themePreset').addEventListener('change',chooseTheme);document.querySelectorAll('[data-theme-select]').forEach(button=>button.addEventListener('click',()=>{$('themePreset').value=button.dataset.themeSelect;if(button.dataset.themeSelect==='custom'){settings.themePreset='custom';settings.colors=colorSettingsFromInputs();renderThemeGallery();openColorPicker('colorAccent');}else chooseTheme();}));bindColorPicker();$('addCategoryBtn').addEventListener('click',addCategory);$('newCategory').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();addCategory();}});
$('saveColors').addEventListener('click',saveColors);
$('resetColors').addEventListener('click',()=>{const c=COLOR_THEMES.emerald;$('themePreset').value='emerald';for(const [id,key] of [['colorBg','bg'],['colorPanel','panel'],['colorPanel2','panel2'],['colorAccent','accent'],['colorText','text'],['colorMuted','muted'],['colorLine','line']])$(id).value=c[key];settings.themePreset='emerald';settings.colors={...c};persistSettings();applyColors(c);updateThemePreview(c);renderColorControls(c);renderThemeGallery();});
$('saveSettings').addEventListener('click',()=>{const start=$('startMonth').value;const initial=Math.max(0,parseMoney($('initialBalance').value));if(!start){showToast('Selecciona el mes de inicio.','warning');return;}settings={...settings,initialBalance:initial,startMonth:start};if(persistSettings()){renderAll();showToast('Configuración financiera guardada.');}});
$('entryTypeSelect').addEventListener('change',()=>{const type=$('entryTypeSelect').value;$('entryType').value=type;$('debtNote').classList.toggle('hidden',type!=='debt');refreshExpenseCategories();});
$('entryForm').addEventListener('submit',saveMovement);
document.addEventListener('input',event=>{if(event.target.matches('[data-money-input]'))handleMoneyInput(event.target);});document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('colorPickerModal').classList.contains('hidden'))closeColorPicker();});
$('closeModal').addEventListener('click',()=>setMovementModalVisible(false));
$('modal').addEventListener('click',event=>{if(event.target===$('modal'))setMovementModalVisible(false);});
['exportPdfHeader','exportPdfHome','exportPdfHistory'].forEach(id=>$(id).addEventListener('click',openExportChooser));
$('closeExportChooser').addEventListener('click',closeExportChooser);
$('exportChooserModal').addEventListener('click',event=>{if(event.target===$('exportChooserModal'))closeExportChooser();});
$('chooseExportPdf').addEventListener('click',()=>{closeExportChooser();buildPdf();});
$('chooseExportExcel').addEventListener('click',()=>{closeExportChooser();buildExcel();});


// Acciones de copia de seguridad: el archivo JSON puede guardarse o compartirse.
$('exportBackupBtn').addEventListener('click',exportBackup);
$('importBackupBtn').addEventListener('click',()=>$('importBackupFile').click());
$('importBackupFile').addEventListener('change',async event=>{
  const file = event.target.files?.[0];
  event.target.value = '';
  if(!file) return;
  try{ await importBackupFile(file); }
  catch(error){ console.error('Error importando la copia:',error); showToast(`No se pudo importar la copia: ${error.message || error}`,'error',8000); }
});

// Inicialización: conserva claves anteriores y guarda categorías detectadas en el historial.
settings.categories=[...CATEGORIES];persistSettings();persistMovements();
['dashboardMonth','budgetMonth','historyMonth'].forEach(id=>$(id).value=selectedMonth);
renderSettings();renderAll();applyColors({...COLOR_THEMES.emerald,...settings.colors});
const isNativeCapacitor=!!(window.Capacitor&&typeof window.Capacitor.isNativePlatform==='function'&&window.Capacitor.isNativePlatform())||(location.protocol==='https:'&&location.hostname==='localhost'&&/(Android|iPhone|iPad)/i.test(navigator.userAgent));
if('serviceWorker'in navigator&&isNativeCapacitor){
  // En APK no se necesita Service Worker: evita que quede app.js antiguo en caché tras actualizar.
  navigator.serviceWorker.getRegistrations().then(registrations=>Promise.all(registrations.map(registration=>registration.unregister()))).catch(error=>console.warn('No se pudieron limpiar Service Workers antiguos:',error));
  if('caches'in window)caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('mi-finanzas-')).map(key=>caches.delete(key)))).catch(()=>{});
}else if('serviceWorker'in navigator&&location.protocol==='https:'&&location.hostname!=='localhost'){
  window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(registration=>registration.update()).catch(error=>console.warn('Service worker no disponible',error)));
}


// Ajusta el modal y el scroll al espacio realmente visible cuando aparece el teclado virtual.
(function setupVisualViewport(){
  const root=document.documentElement;
  const update=()=>{
    const vv=window.visualViewport;
    const height=vv?.height||window.innerHeight;
    // Diferencia entre el viewport de diseño y el viewport visible: zona cubierta por teclado.
    const keyboardInset=vv?Math.max(0,window.innerHeight-(vv.height+Math.max(0,vv.offsetTop||0))):0;
    root.style.setProperty('--app-visual-height',`${Math.max(240,height)}px`);
    root.style.setProperty('--keyboard-inset',`${Math.max(0,keyboardInset)}px`);
  };
  update();
  window.addEventListener('resize',update,{passive:true});
  window.addEventListener('orientationchange',()=>setTimeout(update,120),{passive:true});
  if(window.visualViewport){
    window.visualViewport.addEventListener('resize',update,{passive:true});
    window.visualViewport.addEventListener('scroll',update,{passive:true});
  }
  document.addEventListener('focusin',event=>{
    const field=event.target;
    if(!(field instanceof HTMLElement)||!field.matches('input:not([type="hidden"]),select,textarea'))return;
    setTimeout(()=>{
      const modal=field.closest('#modal');
      if(!modal||!modal.isConnected)return;
      const dialog=field.closest('.dialog');
      if(!dialog)return;
      const fieldRect=field.getBoundingClientRect();
      const dialogRect=dialog.getBoundingClientRect();
      const visibleHeight=window.visualViewport?.height||window.innerHeight;
      const topLimit=Math.max(dialogRect.top,10)+8;
      const bottomLimit=Math.min(dialogRect.bottom,visibleHeight)-28;
      if(fieldRect.bottom>bottomLimit){
        dialog.scrollBy({top:fieldRect.bottom-bottomLimit+18,behavior:'auto'});
      }else if(fieldRect.top<topLimit){
        dialog.scrollBy({top:fieldRect.top-topLimit-12,behavior:'auto'});
      }
    },260);
  });
})();
