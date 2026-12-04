const crmEditForms = new Set(['editClientForm','editPrioritiesForm','editCheckinForm','editUserForm',
  'myProfileForm','settingsForm','fpRenameSectionForm','fpTableForm']);
const crmConfirmForms = new Set([...crmEditForms,'checkinForm','reservationForm','newClientForm','addToWaitlistForm',
  'waitlistCheckinForm','cancelCheckinForm','newUserForm','changePassForm','wppTmplForm','newVoucherForm',
  'fpAddSectionForm','publicForm','browserJournalForm']);
const crmFormBaselines = new WeakMap();

function crmFormSnapshot(form){
  return JSON.stringify([...form.elements].filter(field =>
    ['INPUT','SELECT','TEXTAREA'].includes(field.tagName) &&
    !['button','submit','reset','hidden'].includes(field.type)
  ).map(field=>[field.id || field.name, ['checkbox','radio'].includes(field.type)
    ? field.checked : field.type === 'password' ? field.value : field.value.trim()]));
}

function crmFormReady(form){
  const field = id => form.querySelector('#'+id);
  const value = id => field(id)?.value.trim() || '';
  const name = id => value(id) && validateClientName(value(id)).ok;
  const phone = id => field(id)?.readOnly || (value(id) && validatePhone(value(id)).ok);
  if([...form.elements].some(control => control.willValidate && (!control.validity.valid ||
    (control.required && typeof control.value === 'string' && !control.value.trim())))) return false;
  switch(form.id){
    case 'editClientForm': return !!name('ecName') && phone('ecPhone');
    case 'newClientForm': return !!name('ncName') && phone('ncPhone');
    case 'checkinForm': return !!value('ciName') && (field('ciPhone')?.readOnly || !!name('ciName')) && phone('ciPhone');
    case 'addToWaitlistForm': return !!value('wlName') && (field('wlPhone')?.readOnly || !!name('wlName')) && phone('wlPhone');
    case 'reservationForm': return !!value('rName') && phone('rPhone');
    case 'newUserForm': return phone('nuPhone') && !!form.querySelector('input[name=nuHouses]:checked');
    case 'editUserForm': return phone('euPhone') && !!form.querySelector('input[name=euHouses]:checked');
    case 'myProfileForm': return phone('mpPhone');
    case 'changePassForm': {
      const pass=field('cpNewPass').value;
      return pass===field('cpConfirmPass').value && pass.length>=8 && pass===pass.trim() &&
        /\p{Lu}/u.test(pass) && /\p{Ll}/u.test(pass) && /[0-9]/.test(pass) && /[\p{P}\p{S}]/u.test(pass);
    }
    case 'browserJournalForm': return field('browserJournalPhrase').value.length>=14;
    case 'cancelCheckinForm': return value('cancelCiReason').length>=3;
    default: return true;
  }
}

function crmUpdateCheckinNameFeedback(field,reveal=false){
  if(!field || field.id!=='ciName') return;
  if(reveal) field.dataset.crmNameTouched='true';
  if(field.dataset.crmNameTouched!=='true' || typeof validateClientName!=='function') return;
  const result=validateClientName(field.value);
  let note=field.parentElement?.querySelector('[data-crm-name-error]');
  if(!note){
    note=document.createElement('small');
    note.dataset.crmNameError='true';
    note.setAttribute('role','alert');
    note.style.cssText='display:block;margin-top:4px;color:#b42318;font-size:.82rem;font-weight:600;';
    field.insertAdjacentElement('afterend',note);
  }
  if(result.ok){
    note.hidden=true;
    note.textContent='';
    field.removeAttribute('aria-invalid');
    return;
  }
  note.textContent=result.msg==='Informe pelo menos nome e sobrenome.'
    ? 'Obrigatório preencher nome e sobrenome.'
    : result.msg;
  note.hidden=false;
  field.setAttribute('aria-invalid','true');
}

function crmSetActionReadiness(button,ready){
  button.classList.add('crm-confirm-action');
  if(!ready){
    if(!button.disabled){
      button.dataset.crmReadinessDisabled='yes';
      button.disabled=true;
    }
  } else if(button.dataset.crmReadinessDisabled){
    delete button.dataset.crmReadinessDisabled;
    button.disabled=false;
  }
}

function crmFormRefresh(form){
  if(!form || !crmConfirmForms.has(form.id)) return;
  const editing=crmEditForms.has(form.id) || form.dataset.requiresChange==='true';
  const current=editing ? crmFormSnapshot(form) : null;
  if(editing && !crmFormBaselines.has(form)) crmFormBaselines.set(form,current);
  const ready=(!editing || crmFormBaselines.get(form)!==current) && crmFormReady(form);
  for(const button of [...form.elements].filter(control=>control.type==='submit')){
    if(button.form===form) crmSetActionReadiness(button,ready);
  }
  return ready;
}

function crmResetFormBaseline(form){
  if(!form) return;
  crmFormBaselines.set(form,crmFormSnapshot(form));
  crmFormRefresh(form);
}

function crmRefreshActionForms(){
  for(const form of document.forms) crmFormRefresh(form);
  for(const button of document.querySelectorAll('[data-crm-confirm-field]')){
    const input=document.getElementById(button.dataset.crmConfirmField);
    crmSetActionReadiness(button,!!input?.value.trim() && input.validity.valid &&
      (!button.hasAttribute('data-crm-requires-change') || input.value.trim()!==input.defaultValue.trim()));
  }
}

document.addEventListener('DOMContentLoaded',()=>{
  if(document.getElementById('crm-checkin-compact-styles')) return;
  const style=document.createElement('style');
  style.id='crm-checkin-compact-styles';
  style.textContent=`
    @media screen and (min-width:1101px) and (min-height:700px){
      body:has(#view-checkin.active) .topbar{height:56px;padding-inline:18px}
      body:has(#view-checkin.active) .content{padding:12px 18px 24px}
      body:has(#view-checkin.active) #crmRefreshBar{margin-bottom:7px!important;gap:8px;align-items:center}
      body:has(#view-checkin.active) #crmRefreshBar .btn{padding:6px 10px}
      body:has(#view-checkin.active) .house-context-banner.op-banner{padding:7px 12px;margin-bottom:10px;gap:8px}
      body:has(#view-checkin.active) .op-house-info{gap:9px}
      body:has(#view-checkin.active) .op-house-info img{width:76px;height:36px}
      body:has(#view-checkin.active) .op-nav-menu{gap:6px}
      body:has(#view-checkin.active) .op-nav-btn{padding:6px 10px;font-size:11.5px}
      #view-checkin.active .hero{margin-bottom:9px;gap:12px}
      #view-checkin.active .hero h2{font-size:24px;margin-bottom:3px}
      #view-checkin.active .hero p{font-size:14px}
      #view-checkin.active .kpi-strip{margin-bottom:9px!important;gap:8px}
      #view-checkin.active .kpi-chip{min-width:138px;padding:8px 10px}
      #view-checkin.active .kpi-chip strong{font-size:17px}
      #view-checkin.active>.card{padding:11px}
      #checkinForm .form-grid{gap:8px 10px}
      #checkinForm label,#checkinForm .field label{font-size:11.5px;margin-bottom:3px}
      #checkinForm input,#checkinForm select,#checkinForm textarea{padding:7px 10px;font-size:13.5px;min-height:36px;border-radius:9px}
      #checkinForm .checkin-row-4{gap:8px}
      #checkinForm .people-input-wrapper{gap:4px}
      #checkinForm .people-chip{height:34px;min-width:28px;font-size:12px}
      #checkinForm .priority-pill-toggle{min-height:31px;padding:4px 10px}
      #checkinForm #ciPriorityYesNo{margin-bottom:3px!important}
      #checkinForm .field-help,#checkinForm .lookup-help,#checkinForm .reception-note{font-size:10px;line-height:1.2;margin-top:3px}
      #checkinForm textarea{min-height:52px}
      #checkinForm .form-actions{margin-top:7px}
      #checkinForm .form-actions .btn{padding:6px 10px}
    }
  `;
  document.head.append(style);
});
document.addEventListener('DOMContentLoaded',()=>{
  crmRefreshActionForms();
  const modal=document.getElementById('modalBody');
  if(modal) new MutationObserver(crmRefreshActionForms).observe(modal,{childList:true,subtree:true});
  for(const event of ['input','change','reset','click','focusin']){
    document.addEventListener(event,()=>{
      queueMicrotask(()=>{
        crmUpdateCheckinNameFeedback(document.activeElement);
        crmRefreshActionForms();
      });
    });
  }
  document.addEventListener('focusout',event=>crmUpdateCheckinNameFeedback(event.target,true),true);
  document.addEventListener('submit',event=>{
    if(event.target?.id==='checkinForm'){
      crmUpdateCheckinNameFeedback(event.target.querySelector('#ciName'),true);
    }
    if(crmFormRefresh(event.target)===false){
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },true);
});
