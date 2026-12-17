import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatSurveyDate, formatSubmitted } from './survey-dates.js';

const sections = [
  ['A','Timeliness & Reliability', [['a1','On-Time Delivery'],['a2','Respond promptly'],['a3','Provides accurate info/product & service'],['a4','Service is there when needed'],['a5','Short lead time']]],
  ['B','Quality of Product & Services', [['b1','Provides 100% quality products & service'],['b2','Accepts responsibility of quality works'],['b3','Request constructive improvement'],['b4','Positive feedback'],['b5','Functionality of product/service']]],
  ['C','Responsive to Customer Needs', [['c1','Good listener'],['c2','Delivers to point of use'],['c3','Review changes with customers'],['c4','Competitive cost'],['c5','Is always there when needed']]],
  ['D','Communication with Customer', [['d1','Communication clear'],['d2','Positive attitude'],['d3','Understand customer needs'],['d4','Develops new idea with customer'],['d5','Maintains regular communication']]]
];

const C = {
  navy: rgb(0.025,0.27,0.39), blue: rgb(0.03,0.47,0.66), green: rgb(0.02,0.55,0.31),
  red: rgb(0.88,0.04,0.12), ink: rgb(0.035,0.17,0.25), muted: rgb(0.36,0.45,0.51),
  pale: rgb(0.965,0.98,0.987), line: rgb(0.84,0.89,0.92), white: rgb(1,1,1), track: rgb(0.88,0.92,0.94)
};
const safe = v => String(v ?? '').replace(/[\u{10000}-\u{10FFFF}]/gu,'');
const n = v => Math.max(0, Math.min(5, Number(v) || 0));
const pct = v => Math.max(0, Math.min(100, Number(v) || 0));
function fit(text,font,size,max){ let s=safe(text); while(s.length>1 && font.widthOfTextAtSize(s,size)>max) s=s.slice(0,-1); return s===safe(text)?s:s.slice(0,-1)+'…'; }
function wrap(text,font,size,max,limit=4){ const words=safe(text||'—').split(/\s+/); const lines=[]; let cur=''; for(const w of words){const t=(cur+' '+w).trim(); if(font.widthOfTextAtSize(t,size)<=max) cur=t; else {if(cur)lines.push(cur);cur=w;if(lines.length===limit-1)break;}} if(cur&&lines.length<limit)lines.push(cur); return lines; }
function roundRect(page,x,y,w,h,r,fill,border=C.line,bw=.7){ page.drawRectangle({x:x+r,y,width:w-2*r,height:h,color:fill});page.drawRectangle({x,y:y+r,width:w,height:h-2*r,color:fill}); page.drawCircle({x:x+r,y:y+r,size:r,color:fill});page.drawCircle({x:x+w-r,y:y+r,size:r,color:fill});page.drawCircle({x:x+r,y:y+h-r,size:r,color:fill});page.drawCircle({x:x+w-r,y:y+h-r,size:r,color:fill}); if(border){page.drawLine({start:{x:x+r,y},end:{x:x+w-r,y},thickness:bw,color:border});page.drawLine({start:{x:x+r,y:y+h},end:{x:x+w-r,y:y+h},thickness:bw,color:border});page.drawLine({start:{x,y:y+r},end:{x,y:y+h-r},thickness:bw,color:border});page.drawLine({start:{x:x+w,y:y+r},end:{x:x+w,y:y+h-r},thickness:bw,color:border});}}

export async function buildSurveyPdf(row){
  const pdf=await PDFDocument.create(); const regular=await pdf.embedFont(StandardFonts.Helvetica); const bold=await pdf.embedFont(StandardFonts.HelveticaBold); const italic=await pdf.embedFont(StandardFonts.HelveticaOblique);
  const page=pdf.addPage([595.28,841.89]); const W=595.28, H=841.89;
  // Header
  page.drawRectangle({x:0,y:H-116,width:W,height:116,color:C.navy}); page.drawRectangle({x:0,y:H-118,width:W,height:2,color:C.red});
  try { const here=path.dirname(fileURLToPath(import.meta.url)); const logoBytes=fs.readFileSync(path.join(here,'../assets/images/dpi-logo.png')); const logo=await pdf.embedPng(logoBytes); const sc=Math.min(74/logo.width,42/logo.height); roundRect(page,42,H-91,86,54,6,C.white,null,0); page.drawImage(logo,{x:49,y:H-84,width:logo.width*sc,height:logo.height*sc}); } catch {}
  page.drawText('DPI CUSTOMER EXPERIENCE PORTAL',{x:145,y:H-50,size:7.5,font:bold,color:C.white});
  page.drawText('Voice of Customer',{x:145,y:H-73,size:19,font:bold,color:C.white});
  page.drawText('Customer Feedback Showcase',{x:145,y:H-91,size:8.5,font:regular,color:rgb(.83,.91,.96)});
  // KPI + quote
  const satisfaction=pct(row.overall_percentage); page.drawText(`${satisfaction.toFixed(satisfaction%1?1:0)}%`,{x:255,y:676,size:39,font:bold,color:C.green});
  page.drawText('CUSTOMER SATISFACTION',{x:238,y:660,size:8,font:bold,color:C.muted});
  // Quote panel: preserve the customer's wording, show both quotation marks,
  // and keep the attribution below the comment without overlapping.
  roundRect(page,130,562,335,92,9,C.pale,null,0);
  // Bold blue opening and closing quotation marks sit directly beside the comment.
  // The feedback retains its original wording; only the quotation marks are styled.
  const comment=safe(row.comments||'').replace(/\s+/g,' ').trim()||'No written comment provided.';
  const textX=172, textWidth=255, quoteMarkSize=15;
  function wrapQuote(text,size){
    const lines=[];let current='';
    for(const word of text.split(/\s+/)){
      const candidate=current?current+' '+word:word;
      if(italic.widthOfTextAtSize(candidate,size)<=textWidth){current=candidate;continue;}
      if(current){lines.push(current);current='';}
      for(const ch of word){
        if(current&&italic.widthOfTextAtSize(current+ch,size)>textWidth){lines.push(current);current='';}
        current+=ch;
      }
    }
    if(current)lines.push(current);
    return lines;
  }
  let quoteSize=7.6,quoteLines=[];
  do{quoteLines=wrapQuote(comment,quoteSize);if(quoteLines.length<=5)break;quoteSize=Math.round((quoteSize-.2)*10)/10;}while(quoteSize>=6);
  if(quoteLines.length>5){
    quoteLines=quoteLines.slice(0,5);
    let last=quoteLines[4];
    while(last&&italic.widthOfTextAtSize(last+'…',quoteSize)>textWidth-14)last=last.slice(0,-1);
    quoteLines[4]=last+'…';
  }
  // Ensure the closing mark has room beside the last line, without floating at the panel edge.
  let lastIndex=quoteLines.length-1;
  let last=quoteLines[lastIndex];
  if(italic.widthOfTextAtSize(last,quoteSize)>textWidth-12){
    const words=last.split(' ');
    if(words.length>1 && quoteLines.length<5){
      quoteLines[lastIndex]=words.slice(0,-1).join(' ');
      quoteLines.push(words[words.length-1]);
      lastIndex++;
    }else{
      while(last&&italic.widthOfTextAtSize(last+'…',quoteSize)>textWidth-13)last=last.slice(0,-1);
      quoteLines[lastIndex]=last+'…';
    }
  }
  const startY=630, lineHeight=11;
  page.drawText('“',{x:textX-14,y:startY-2,size:quoteMarkSize,font:bold,color:C.blue});
  quoteLines.forEach((line,i)=>page.drawText(line,{x:textX,y:startY-i*lineHeight,size:quoteSize,font:italic,color:C.ink}));
  const endY=startY-lastIndex*lineHeight;
  const endX=textX+italic.widthOfTextAtSize(quoteLines[lastIndex],quoteSize)+3;
  page.drawText('”',{x:endX,y:endY-2,size:quoteMarkSize,font:bold,color:C.blue});
  const who=[row.customer_name,row.customer_company,row.location].filter(Boolean).map(safe).join('  |  ');
  page.drawText(fit(who,bold,6.3,270),{x:172,y:569,size:6.3,font:bold,color:C.ink});
  page.drawText('20-POINT ASSESSMENT MATRIX',{x:42,y:552,size:10,font:bold,color:C.ink});

  const cardW=248, cardH=150, gapX=15, left=42, topY=536;
  sections.forEach((sec,si)=>{
    const col=si%2,rowi=Math.floor(si/2); const x=left+col*(cardW+gapX), y=topY-cardH-rowi*(cardH+10); const [letter,title,items]=sec; const avgKey='avg_'+items[0][0][0]; const avg=n(row[avgKey]); const percentage=avg*20;
    roundRect(page,x,y,cardW,cardH,7,C.white,C.line,.8); page.drawCircle({x:x+22,y:y+cardH-22,size:13,color:C.blue}); page.drawText(letter,{x:x+17.3,y:y+cardH-27,size:14,font:bold,color:C.white});
    page.drawText(fit(title,bold,8,145),{x:x+43,y:y+cardH-19,size:8,font:bold,color:C.ink}); page.drawText(`Section Average: ${avg.toFixed(2)} / 5.00`,{x:x+43,y:y+cardH-31,size:6.2,font:bold,color:C.ink});
    page.drawText(`${percentage.toFixed(percentage%1?1:0)}%`,{x:x+205,y:y+cardH-23,size:13,font:bold,color:C.green});
    page.drawRectangle({x:x+43,y:y+cardH-44,width:190,height:7,color:C.track}); page.drawRectangle({x:x+43,y:y+cardH-44,width:190*(percentage/100),height:7,color:C.blue});
    items.forEach(([key,label],ii)=>{const yy=y+cardH-65-ii*16; page.drawRectangle({x:x+10,y:yy-5,width:14,height:13,color:C.pale}); page.drawText(String(si*5+ii+1),{x:x+14,y:yy-1,size:6.2,font:bold,color:C.ink}); page.drawText(fit(label,regular,6.2,133),{x:x+31,y:yy-1,size:6.2,font:regular,color:C.ink}); const score=n(row[key]); page.drawText(`${score||0}/5`,{x:x+171,y:yy-1,size:6.3,font:bold,color:C.ink}); page.drawRectangle({x:x+197,y:yy-3,width:38,height:6,color:C.track}); page.drawRectangle({x:x+197,y:yy-3,width:38*(score/5),height:6,color:C.blue});});
  });
  // Project snapshot: use the existing blank area below the assessment matrix.
  // Keep all 20 ratings and the customer's quote in their original positions.
  roundRect(page,42,77,511,139,7,C.navy,null,0);
  const labelColor=rgb(.78,.9,.96);
  page.drawText('PROJECT SNAPSHOT',{x:60,y:203,size:7,font:bold,color:labelColor});
  function snapshotText(value){
    // PDF standard fonts have limited glyph coverage; use a visible fallback
    // for unsupported characters in project metadata instead of failing the PDF.
    return [...String(value||'—').replace(/\s+/g,' ').trim()].map(ch=>{
      try{regular.encodeText(ch);return ch}catch{return '?'}
    }).join('')||'—';
  }
  function snapshotLines(value,size,width){
    const lines=[];let line='';
    for(const word of snapshotText(value).split(' ')){
      const next=line?line+' '+word:word;
      if(regular.widthOfTextAtSize(next,size)<=width){line=next;continue}
      if(line){lines.push(line);line=''}
      for(const ch of word){
        if(line&&regular.widthOfTextAtSize(line+ch,size)>width){lines.push(line);line=''}
        line+=ch;
      }
    }
    if(line)lines.push(line);
    return lines;
  }
  function snapshotField(label,value,x,y,width,maxLines){
    page.drawText(label,{x,y,size:7,font:bold,color:labelColor});
    let size=8,lines=snapshotLines(value,size,width);
    while(lines.length>maxLines&&size>6.5){size=Math.max(6.5,size-.5);lines=snapshotLines(value,size,width)}
    if(lines.length>maxLines){
      lines=lines.slice(0,maxLines);
      let last=lines[maxLines-1];
      while(last&&regular.widthOfTextAtSize(last+'…',size)>width)last=last.slice(0,-1);
      lines[maxLines-1]=last+'…';
    }
    lines.forEach((line,i)=>page.drawText(line,{x,y:y-10-i*9,size,font:regular,color:C.white}));
  }
  snapshotField('PROJECT NO.',row.project_no,60,189,231,2);
  snapshotField('SURVEY DATE',formatSurveyDate(row.survey_date),338,189,88,1);
  snapshotField('SUBMITTED (MYT)',formatSubmitted(row.submitted_at).date,436,189,101,1);
  snapshotField('EQUIPMENT ID ON-SITE',row.equipment_on_site,60,157,470,3);
  snapshotField('CREW ON-SITE',row.crew_on_site,60,117,470,3);
  page.drawLine({start:{x:42,y:58},end:{x:553,y:58},thickness:.7,color:C.line}); page.drawText(`${safe(row.reference_no||'')}  |  Generated by DPI Customer Experience Portal`,{x:42,y:43,size:6.5,font:regular,color:C.muted}); page.drawText('Page 1 of 1',{x:508,y:43,size:6.5,font:regular,color:C.muted});
  const bytes=await pdf.save(); return Buffer.from(bytes).toString('base64');
}
