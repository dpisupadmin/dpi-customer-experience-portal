// Presentation only: survey_date is a civil date; submitted_at is a timestamp.
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const myt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
});
function label(year, month, day) {
  return MONTHS[Number(month)-1] ? `${day}-${MONTHS[Number(month)-1]}-${year}` : '';
}
export function formatSurveyDate(value) {
  const m = String(value ?? '').match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T)/);
  if (!m) return '';
  return label(m[1],m[2],m[3]);
}
export function formatSubmitted(value) {
  if (!value) return {date:'',time:''};
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return {date:'',time:''};
  const p = Object.fromEntries(myt.formatToParts(date).map(x=>[x.type,x.value]));
  return {date:label(p.year,p.month,p.day),time:`${p.hour}:${p.minute}:${p.second}`};
}
