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


function crmInitCheckinListSummary(){
  const root=document.getElementById('view-checkin-list');
  const summary=document.getElementById('checkinListKpiSummary');
  const hero=root?.querySelector('.hero');
  if(!root||!summary||!hero) return;

  if(!document.getElementById('crm-checkin-list-summary-style')){
    const style=document.createElement('style');
    style.id='crm-checkin-list-summary-style';
    style.textContent=`
      #view-checkin-list .hero{align-items:flex-start;flex-wrap:wrap;gap:12px}
      #view-checkin-list #crmCheckinListHeaderStats{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:3px 12px;margin-left:auto;color:var(--ink);font-size:26px;line-height:1.2;font-weight:700}
      #view-checkin-list #crmCheckinListHeaderStats>span{white-space:nowrap}
      #view-checkin-list #crmCheckinListHeaderStats>span+span:before{content:'•';color:var(--muted);margin-right:12px}
      #view-checkin-list #checkinListKpiSummary{display:none!important}
      #view-checkin-list #checkinListDateFilter{min-width:205px}
      @media(max-width:1100px){
        #view-checkin-list #crmCheckinListHeaderStats{font-size:20px;justify-content:flex-start;margin-left:0}
      }
      @media(max-width:720px){
        #view-checkin-list #crmCheckinListHeaderStats{font-size:16px;gap:3px 8px}
        #view-checkin-list #crmCheckinListHeaderStats>span+span:before{margin-right:8px}
        #view-checkin-list #checkinListDateFilter{min-width:0}
      }
    `;
    document.head.append(style);
  }

  let stats=hero.querySelector('#crmCheckinListHeaderStats');
  if(!stats){
    stats=document.createElement('div');
    stats.id='crmCheckinListHeaderStats';
    stats.setAttribute('role','group');
    stats.setAttribute('aria-label','Totais dos check-ins');
    stats.setAttribute('aria-live','polite');
    hero.append(stats);
  }

  const updateDateOptions=()=>{
    const select=document.getElementById('checkinListDateFilter');
    if(!select) return;
    const format=date=>new Intl.DateTimeFormat('pt-BR').format(date);
    const today=new Date();
    const yesterday=new Date(today);
    yesterday.setDate(yesterday.getDate()-1);
    const labels={today:'Hoje: '+format(today),yesterday:'Ontem: '+format(yesterday)};
    for(const [value,label] of Object.entries(labels)){
      const option=[...select.options].find(item=>item.value===value);
      if(option) option.textContent=label;
    }
  };

  const moveTotals=()=>{
    updateDateOptions();
    const children=[...summary.children];
    const checkins=children.find(node=>node.textContent.includes('Total Check-ins:'));
    const people=children.find(node=>node.textContent.includes('Pessoas Atendidas:'));
    if(!checkins||!people) return;
    checkins.className='crm-checkin-total';
    people.className='crm-checkin-total';
    stats.replaceChildren(checkins,people);
    summary.replaceChildren();
  };

  const observer=new MutationObserver(moveTotals);
  observer.observe(summary,{childList:true,subtree:true});
  moveTotals();
}
document.addEventListener('DOMContentLoaded',crmInitCheckinListSummary);


function crmInitCheckinHeaderPriorityLayout(){
  const view=document.getElementById('view-checkin');
  if(!view) return;

  const title=view.querySelector('.hero h2');
  const titleGroup=title?.parentElement;
  const kpiStrip=view.querySelector('.kpi-strip');
  if(title&&titleGroup&&kpiStrip&&!titleGroup.querySelector('.crm-checkin-title-line')){
    const titleLine=document.createElement('div');
    titleLine.className='crm-checkin-title-line';
    titleGroup.insertBefore(titleLine,title);
    titleLine.append(title,kpiStrip);
  }

  const priorityGroup=document.getElementById('ciPriorityYesNo');
  const priorityField=priorityGroup?.closest('.field');
  const priorityLabel=priorityField&&[...priorityField.children].find(node=>
    node.tagName==='LABEL'&&node.textContent.includes('Prioridade'));
  if(priorityGroup&&priorityField&&priorityLabel&&!priorityField.querySelector('.crm-priority-choice-row')){
    const choiceRow=document.createElement('div');
    choiceRow.className='crm-priority-choice-row';
    priorityField.insertBefore(choiceRow,priorityLabel);
    choiceRow.append(priorityLabel,priorityGroup);
  }

  if(!document.getElementById('crm-checkin-header-priority-style')){
    const style=document.createElement('style');
    style.id='crm-checkin-header-priority-style';
    style.textContent=`
      #view-checkin .crm-checkin-title-line{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
      #view-checkin .crm-checkin-title-line h2{margin:0;white-space:nowrap}
      #view-checkin .crm-checkin-title-line .kpi-strip{margin:0!important;padding:0;gap:8px;overflow:visible;flex-wrap:wrap}
      #view-checkin .crm-checkin-title-line .kpi-chip{min-width:125px;padding:6px 10px}
      #view-checkin .crm-checkin-title-line .kpi-chip span{font-size:10px}
      #view-checkin .crm-checkin-title-line .kpi-chip strong{font-size:17px}
      #view-checkin .crm-priority-choice-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
      #view-checkin .crm-priority-choice-row>label{margin:0!important;line-height:1.2}
      #view-checkin #ciPriorityYesNo{display:flex!important;align-items:center;gap:8px;margin:0!important}
      #view-checkin #ciPriorityYesNo .priority-pill-toggle{width:120px;min-width:120px;min-height:30px;padding:3px 12px;justify-content:center;gap:6px}
      #view-checkin #ciPriorityYesNo .priority-pill-toggle input{width:16px!important;height:16px!important;min-height:0!important;padding:0!important;margin:0!important;flex:0 0 auto}
      #view-checkin #ciPriorityYesNo .priority-pill-toggle span{font-size:12px}
      @media(max-width:720px){
        #view-checkin .crm-checkin-title-line{align-items:flex-start}
        #view-checkin .crm-priority-choice-row{gap:8px}
      }
    `;
    document.head.append(style);
  }
}
document.addEventListener('DOMContentLoaded',crmInitCheckinHeaderPriorityLayout);


function crmInitUnifiedCheckinTotals(){
  const listStats=document.getElementById('crmCheckinListHeaderStats');
  const checkinView=document.getElementById('view-checkin');
  const checkinHero=checkinView?.querySelector('.hero');
  const kpiStrip=checkinView?.querySelector('.kpi-strip');
  if(checkinView&&checkinHero&&kpiStrip){
    const title=checkinHero.querySelector('h2');
    const titleGroup=title?.parentElement;
    if(title&&titleGroup&&!titleGroup.querySelector('.crm-checkin-title-line')){
      const titleLine=document.createElement('div');
      titleLine.className='crm-checkin-title-line';
      titleGroup.insertBefore(titleLine,title);
      titleLine.append(title,kpiStrip);
    }
    const titleLine=checkinHero.querySelector('.crm-checkin-title-line');
    const action= [...checkinHero.children].find(node=>
      node!==titleGroup&&node.querySelector('button[onclick*="checkin-list"]'));
    if(titleLine&&kpiStrip.parentElement!==checkinHero){
      checkinHero.insertBefore(kpiStrip,action||null);
    }
    kpiStrip.classList.add('crm-checkin-summary-inline');
    const labels=[...kpiStrip.querySelectorAll('.kpi-chip>span')];
    if(labels[0]) labels[0].textContent='Total Check-ins:';
    if(labels[1]) labels[1].textContent='Pessoas Atendidas:';
    const values=[...kpiStrip.querySelectorAll('.kpi-chip>strong')];
    values[0]?.classList.add('crm-checkin-count');
    values[1]?.classList.add('crm-checkin-people');
  }

  if(!document.getElementById('crm-unified-checkin-totals-style')){
    const style=document.createElement('style');
    style.id='crm-unified-checkin-totals-style';
    style.textContent=`
      #view-checkin-list #crmCheckinListHeaderStats,
      #view-checkin.active .crm-checkin-summary-inline{font-size:24px;line-height:1.2;font-weight:700}
      #view-checkin.active .hero{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:start;gap:12px}
      #view-checkin.active .crm-checkin-title-line{display:block}
      #view-checkin.active .crm-checkin-title-line h2{font-size:24px}
      #view-checkin.active .hero .crm-checkin-summary-inline{display:flex;align-items:baseline;justify-content:flex-end;gap:0;overflow:visible;min-width:0;margin:0!important;padding:0}
      #view-checkin.active .crm-checkin-summary-inline>.kpi-chip{display:inline-flex;align-items:baseline;gap:5px;min-width:0;white-space:nowrap;padding:0;background:transparent;border:0;border-radius:0;box-shadow:none}
      #view-checkin.active .crm-checkin-summary-inline>.kpi-chip>span{display:inline;color:var(--ink);font-size:24px;font-weight:700}
      #view-checkin.active .crm-checkin-summary-inline>.kpi-chip>strong{font-size:24px;font-weight:750}
      #view-checkin.active .crm-checkin-summary-inline>.kpi-chip+.kpi-chip:before{content:'•';color:var(--muted);margin:0 12px}
      #view-checkin.active .crm-checkin-summary-inline .crm-checkin-count,
      #view-checkin-list #crmCheckinListHeaderStats>span:first-child strong{color:var(--accent)}
      #view-checkin.active .crm-checkin-summary-inline .crm-checkin-people,
      #view-checkin-list #crmCheckinListHeaderStats>span:last-child strong{color:#15803d}
      @media(max-width:1100px){
        #view-checkin.active .hero{display:flex;align-items:flex-start;flex-wrap:wrap}
        #view-checkin.active .hero .crm-checkin-summary-inline{order:3;width:100%;justify-content:flex-start;flex-wrap:wrap}
        #view-checkin.active .crm-checkin-summary-inline>.kpi-chip>span,
        #view-checkin.active .crm-checkin-summary-inline>.kpi-chip>strong,
        #view-checkin-list #crmCheckinListHeaderStats{font-size:20px}
      }
      @media(max-width:720px){
        #view-checkin.active .crm-checkin-summary-inline>.kpi-chip>span,
        #view-checkin.active .crm-checkin-summary-inline>.kpi-chip>strong,
        #view-checkin-list #crmCheckinListHeaderStats{font-size:16px}
      }
    `;
    document.head.append(style);
  }
}
document.addEventListener('DOMContentLoaded',crmInitUnifiedCheckinTotals);


function crmSyncResponsiveMenuButtons(){
  const menuButton=document.getElementById('menuBtn');
  const desktopButton=document.getElementById('topbarCollapseBtn');
  const mobileQuery=window.matchMedia('(max-width: 820px)');
  const sync=()=>{
    const isMobile=mobileQuery.matches;
    if(menuButton){
      menuButton.style.display=isMobile?'inline-flex':'none';
      menuButton.setAttribute('aria-label','Abrir menu lateral');
      menuButton.title='Abrir menu lateral';
      menuButton.onclick=()=>{
        if(typeof toggleMobileSidebar==='function') toggleMobileSidebar();
      };
    }
    if(desktopButton) desktopButton.style.display=isMobile?'none':'inline-flex';
  };
  sync();
  if(typeof mobileQuery.addEventListener==='function') mobileQuery.addEventListener('change',sync);
  else if(typeof mobileQuery.addListener==='function') mobileQuery.addListener(sync);
}
document.addEventListener('DOMContentLoaded',crmSyncResponsiveMenuButtons);
