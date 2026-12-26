// Off by default. Record public paths only, with an explicit local choice.
(() => {
  const key='tik.visits';
  const status=document.getElementById('countStatus');
  const blocked=navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true;
  function enabled(){
    try{return !blocked && localStorage.getItem(key)==='yes'}catch{return false}
  }
  function count(){
    if(enabled() && /^\/(?:[a-z0-9-]+\/)*$/.test(location.pathname))
      fetch('https://SITE_CODE.goatcounter.com/count?p='+encodeURIComponent(location.pathname),{
        mode:'no-cors',cache:'no-store',referrerPolicy:'no-referrer',credentials:'omit'
      }).catch(()=>{});
  }
  function change(value){
    const previous=enabled();
    try{localStorage.setItem(key,value)}catch{}
    if(!previous)count();
    status.textContent=enabled()?'Ölçüm açık.':'Ölçüm kapalı.';
  }
  if(status){
    document.getElementById('countYes').onclick=()=>change('yes');
    document.getElementById('countNo').onclick=()=>change('no');
    status.textContent=enabled()?'Ölçüm açık.':'Ölçüm kapalı.';
  }
  count();
})();
