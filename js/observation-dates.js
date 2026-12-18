// Keep the browser's local-time conversion, but use an unambiguous English month.
function fmtObservation(value){
  if(!value)return '—';
  const date=new Date(value);
  if(!Number.isFinite(date.getTime()))return '—';
  const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const pad=n=>String(n).padStart(2,'0');
  const hour=date.getHours();
  return pad(date.getDate())+'-'+months[date.getMonth()]+'-'+date.getFullYear()+
    ', '+(hour%12||12)+':'+pad(date.getMinutes())+':'+pad(date.getSeconds())+' '+(hour<12?'AM':'PM');
}
