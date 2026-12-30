'use strict';
(() => {
  // The public Pages URL just forwards. Never ask for the report key on a shared origin.
  const dashboard = 'https://vesper-relay-stats.infraviolet.workers.dev/stats/';
  if (location.origin === 'https://pavelvasin.github.io') {
    location.replace(dashboard);
    window.readVesperStats = () => new Promise(()=>{});
    return;
  }
  const el=id=>document.getElementById(id);
  const lock=el('access'), form=el('unlock'), key=el('report-key');
  let access='';
  try { access=sessionStorage.getItem('read-access')||''; } catch {}
  function forget() {
    access='';
    try { sessionStorage.removeItem('read-access'); } catch {}
  }
  el('lock').onclick=()=>{forget();location.reload();};
  lock.oncancel=event=>event.preventDefault();
  const query=(days,token)=>fetch('/report?days='+days,{
    headers:{Authorization:'Bearer '+token}, cache:'no-store',credentials:'omit',
    redirect:'error',referrerPolicy:'no-referrer'
  });
  window.readVesperStats = async days => {
    if(access) {
      const previous=await query(days,access);
      if(previous.ok)return previous.json();
      if(previous.status!==401)throw new Error('Report unavailable');
      forget();
    }
    if(!lock.open)lock.showModal();
    key.focus();
    return new Promise(resolve=>{
      form.onsubmit=async event=>{
        event.preventDefault();
        const token=key.value.trim();
        if(!token)return;
        const button=form.querySelector('button');
        button.disabled=true;
        el('auth-error').textContent='';
        try{
          const response=await query(days,token);
          if(response.status===401){
            el('auth-error').textContent='Ключ не подошёл. Проверьте его и повторите попытку.';
            key.select();return;
          }
          if(!response.ok)throw new Error('Report unavailable');
          const data=await response.json();
          access=token;
          try {sessionStorage.setItem('read-access',token);}catch{}
          form.reset();lock.close();resolve(data);
        }catch{
          el('auth-error').textContent='Не удалось загрузить отчёт. Попробуйте ещё раз.';
        }finally{button.disabled=false;}
      };
    });
  };
})();
