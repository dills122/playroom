// All the drawings share one line weight so they can travel from the room to the printed file.
const Art = (() => {
  const ink='#111426',cream='#fff3b4',red='#f44218',gold='#ffca19',blue='#52cefa',metal='#acc1ce',green='#a0e435';
  const p=(d,c='none',s='')=>'<path d="'+d+'" fill="'+c+'" '+s+'/>';
  const c=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
  const rect=(x,y,w,h,col,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+col+'"/>';
  const g=(t,art,extra='')=>'<g transform="'+t+'" '+extra+'>'+art+'</g>';
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const text=(x,y,t,size=24,col=ink)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+col+'" font-family="Impact, Arial Black, sans-serif" stroke="none" font-weight="900" font-size="'+size+'">'+t+'</text>';
  const dots='<defs><pattern id="tones" patternUnits="userSpaceOnUse" width="7" height="7"><circle r="1.35" cx="2" cy="2" fill="#151728" stroke="none"/></pattern></defs>';
  const pen='stroke="'+ink+'" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"';
  function stage(contents,label) {
    return '<svg viewBox="0 0 640 420" role="img" aria-label="'+label+'" xmlns="http://www.w3.org/2000/svg" '+pen+'>'+dots+contents+'</svg>';
  }
  const burst=(n,r,x,y,s=0.6)=>'M'+repeat(n*2,i=>[x+Math.cos(i*Math.PI/n)*r*(i%2?s:1),y+Math.sin(i*Math.PI/n)*r*(i%2?s:1)].map(Math.round).join(',')+' ')+'Z';
  const print=(bg,fg)=>rect(0,0,640,420,bg)+repeat(18,i=>g('rotate('+i*20+' 320 211)',p('M320 211L255 -210H362Z',fg,'stroke="none"')))+p('M0 0H480L0 220ZM640 200V420H185Z','url(#tones)','opacity=".35" stroke="none"');
  function badge(n) {
    const fill=[gold,blue,green,'#ff8639','#cb92ff'][n];
    return c(0,0,73,fill)+c(0,0,62,ink)+
      p(['M-52 16L5-52H37L9-9H46L-21 53-6 13Z',
         'M-55 10L52-39 26 42-2 14 19-10-16 9-21 34-28 15Z',
         'M0-53L13-14 55-12 22 11 33 52 0 26-38 51-24 10-54-11-12-14Z',
         'M-51-10L-23-39 23-39 51-10 0 49ZM-51-10H51M-20-10L0 48 20-10 0-39-20-10',
         'M-52 21L-52-30-21-11 0-42 15-9 53-30 43 26-45 26ZM-42 37H41'][n],fill,'stroke-width="3"');
  }
  function objective(n) {
    if(n===0)return g('rotate(-16)',p('M-23 71v75q0 37 45 10V68Z','#ffba52')+rect(-89,-129,178,231,red,42)+
      p('M-87 67Q-64 28-57 54T-25 21Q-3 54 9 20L27 82Q44 94 54 50L87 38V62Q86 103 50 103H-54Q-80 101-87 67','#fc921d')+
      p('M-84-35v-56q0-38 37-38h93q41 1 41 42v81Q67-39 54 4L31-18 12 2-4-44Q-29-11-43-50L-58-21Z','#c3faff')+
      p('M-62-81Q-65-106-35-106h20M-62-62v4M-61-9v31','none','stroke="white" stroke-width="10"')+
      p('M8-124L75-90 39-46M-51 60l36 11 38 17 53-24','none','stroke-width="3" stroke="#c32d24"')+
      p('M-134 60q-33 39-1 47 31-9 1-47ZM130-3q-24 47 2 46 26-2-2-46Z',blue));
    if(n===1)return g('rotate(11)',rect(-69,-104,136,60,metal,21)+rect(-146,-74,292,211,red,20)+rect(-145,-59,290,75,'#f6821e',12)+
      p('M-144 19h286M-122 123h244M-80-69h51M58-69h33')+rect(-23,-15,46,67,metal,3)+rect(-10,-3,20,26,ink)+
      p('M-115 39l42-11 26 32-11 49-60-15Z',gold)+text(-86,86,'V',46)+
      p('M78 42l40 26-38 38-26-24Z',cream)+p('M78 54l22 16-20 17')+p('M-127-42H-51','none','stroke="#fff9bf" stroke-width="9"'));
    return g('rotate(-12)',rect(-48,-153,96,46,red,12)+rect(-19,-138,38,54,metal)+p('M-92-94l-32-27m218 23l38-29','none','stroke-width="18"')+
      c(0,14,137,gold)+c(0,14,112,cream)+repeat(12,i=>g('rotate('+i*30+' 0 14)',p('M0-67V-82','none','stroke-width="8"')))+
      p('M-41-4L0 14 48-32','none','stroke-width="14"')+p('M0 14L41 81','none','stroke="#d43a20"')+c(0,14,9,red));
  }
  function poster(n) {
    return print(['#008ad4','#cb321a','#784acc'][n],['#45d7fd','#f76829','#9b6cf0'][n])+
      p(burst(17,204,320,202,.69),gold)+p(burst(17,180,320,202,.62),cream,'stroke="none"')+
      repeat(5,i=>g('translate('+[87,102,531,567,513][i]+' '+[103,274,110,246,318][i]+')',p(burst(4,19+i*3,0,0,.27),cream)))+
      g('translate(320 197)',objective(n));
  }
  const wheel=(x,y,r)=>c(x,y,r,ink)+c(x,y,r*.72,'#5c6e83')+c(x,y,r*.47,metal)+c(x,y,r*.19,gold);
  const wheelSet=wheel(-121,61,48)+wheel(120,61,48);
  const cockpit=p('M-95-39Q-53-144 45-83Q72-66 75-31Z',blue)+p('M-29-92L-9-40M34-82L51-33')+
      p('M-65-58l25-20m46 7 13 11','none','stroke="white" stroke-width="7"');
  function ride(n) {
    if(n===0)return wheelSet+rect(-206,-42,392,83,red,12)+p('M-200-45l105-5 25-43H41L100-40l83 4 29 38-20 27-360 17-55-13Z',red)+
      cockpit+p('M-211 8H194l-17 26-369 8Z','#a82b2a')+
      rect(163,-28,34,27,gold)+rect(-212,-16,29,28,cream)+
      p('M-95-9l33 14-46 27 90-28-27-12 57-10Z',gold)+p('M-200-46l-26-66 61-9 18 77Z',metal)+
      p('M-193-82l29-7M-188-67l27-6M33-25v52m13-43h16')+g('translate(96 -1) scale(.4)',badge(0));
    if(n===1)return p('M-191-7l-49-113 58 10 109 85 45-78 48 6-13 62Z',gold)+rect(-213,-18,62,76,metal,8)+
      p('M-186-9Q-71-43 44-36 181-33 224 7 80 89-172 47Z',red)+cockpit+
      p('M-164 30Q83 66 224 7Q89 98-171 46Z','#96253c')+
      p('M32 4l-103 15-87 94 70 2Z',gold)+p('M-116 72l58-4 17-15-62 4Z',red)+
      p('M200-4l48 16-50 15Z',metal)+p('M239-72v164','none','stroke-width="12"')+
      c(240,10,14,gold)+g('translate(125 5) scale(.31)',badge(1));
    return p('M-151-12l-58-48 14 68-28 37 71-18Z',metal)+p('M-63-45v-46h38v-38H7v61h29v33Z',gold)+
      rect(-73,-142,65,32,metal,9)+p('M-161 0Q-160-65-10-65 161-83 195 10 185 97 7 87-138 90-161 0Z','#ff9f12')+
      p('M-136 41Q70 81 190 27Q162 94-2 88-98 84-136 41Z',red)+
      [-73,1,75].map(x=>c(x,0,32,metal)+c(x,0,22,blue)+p('M'+(x-9)+' 0l13-11','none','stroke="white"')).join('')+
      p('M186 10h36l14-25v50l-14-20h-36Z',metal)+p('M-152 16l-35-5m28-9-29-7');
  }
  function hangar(n) {
    return rect(0,0,640,420,'#293f5e')+repeat(10,i=>p('M'+(i*78)+' 0v366','none','stroke="#435876" stroke-width="45"'))+
      rect(65,58,510,264,'#7597b9',33)+rect(87,84,466,236,'#1b2743',25)+
      repeat(6,i=>rect(95,100+i*34,450,32,'#394967',3))+
      text(316,232,'0'+(n+1),164,'#566d83')+
      repeat(3,i=>rect(96+162*i,27,123,16,'#fffaad',6))+
      [22,585].map(x=>repeat(5,i=>rect(x,65+i*46,32,19,i===n?'#8fea43':'#8d4751',5))).join('')+
      p('M0 314H640V420H0Z','#8c98af')+repeat(12,i=>p('M'+(i*58)+' 316l'+((i-5)*24)+' 104','none','stroke-width="2"'))+
      rect(0,320,640,21,'#fab732')+repeat(18,i=>p('M'+i*39+' 320l-11 21h16l11-21Z',ink))+
      '<ellipse cx="332" cy="355" rx="237" ry="22" fill="#151830" opacity=".62" stroke="none"/>'+
      '<g class="vehicle">'+g('translate(320 216) scale(1.19)',ride(n))+'</g>';
  }
  const tail=[
    rect(-183,-5,131,29,red,14)+rect(-214,-23,67,64,metal,12)+p('M-202-6h37m-37 15h37m-37 15h37')+p('M-187 39q61 111 150 15','none','stroke-width="10"'),
    p('M-111-24l-99-41-10 44 62 21-62 19 10 41 104-30Z',blue)+p('M-171-49l-20 104m47-87-14 73')+c(-179,0,21,gold),
    rect(-196,-43,103,82,'#75be4d',14)+rect(-162,-65,45,21,metal)+p('M-183-26h72m-72 53h72m-48-2 24-43 21 45Z',cream)
  ];
  const head=[
    p('M90-25h72l9-39 46-14v142l-44-10-11-38H90Z',red)+p('M178-60l12 102m-95-40h62'),
    rect(95,-19,82,38,metal)+c(192,0,45,cream)+p('M192-38Q249 6 190 33 152 32 166-11 191-35 204-7 215 13 186 10','none','stroke="#df3c28" stroke-width="9"'),
    rect(98,-31,87,62,blue,3)+rect(169,-54,33,108,metal,6)+p('M205-47q62 49 2 97Z','#8affdc')+p('M214-28l9 26','none','stroke="white" stroke-width="6"')
  ];
  function gadget(a,b) {
    return tail[b]+head[a]+p('M-104 31l-19 83 59 5 32-78Z','#a66840')+
      p('M-109 69l46 8m-48 9 39 7m-42 6 34 5M-26 40q-2 47 33 11')+
      rect(-119,-55,232,108,gold,10)+rect(-92,-73,70,26,red,6)+rect(-29,-80,58,34,metal,4)+
      p('M-116 19l218-13v44l-217 5Z','#e38417')+
      repeat(3,i=>p('M'+(-92+18*i)+' -27l7 44','none','stroke-width="8"'))+
      rect(64,-56,23,112,metal)+g('translate(14 -1) scale(.51)',badge(a+b>4?0:a+b));
  }
  function bench(a,b) {
    return rect(0,0,640,420,'#174a82')+
      repeat(25,i=>p('M'+(i*28)+' 0v420M0 '+i*28+'h640','none','stroke="#4172a5" stroke-width="1"'))+
      p('M28 20h584v380H28ZM34 361h572M387 364v31','none','stroke="#c3f4ff" stroke-width="2"')+
      text(150,388,'2 × 4   TECHNOLOGY',19,'#cfedfc')+text(492,388,'MK. '+(a+1)+(b+1),21,cream)+
      p('M72 205v-76h81l8 12m198-35 68-55h115m-99 240 28 33h118M37 70h85m-85 9h57','none','stroke="#9fdbfc" stroke-width="3"')+
      '<g class="device">'+g('translate(309 192) rotate(-12) scale(1.06)',gadget(a,b))+'</g>';
  }
  const clouds=(x,y)=>g('translate('+x+' '+y+')',p('M-92 0q20-28 45-17 25-54 61-23 32-26 55 28l53 10z',cream,'stroke="none"'));
  function place(n) {
    if(n===0)return rect(-180,-38,360,130,'#f7793e')+p('M-205-68h401v39h-401Z',red)+
      repeat(6,i=>rect(-163+i*55,-19,38,60,blue))+
      rect(-55,-83,110,175,'#ecbf75')+p('M-75-78L0-137 75-78Z',red)+
      rect(-35,14,70,78,'#37849a')+c(0,-55,21,cream)+p('M-14-55h14v-16M0 16v76')+
      g('translate(0 -6)',rect(-72,-13,144,30,cream)+text(0,11,'SCHOOL',22));
    if(n===1)return p('M-48-41L-85 92h18l31-123L44 92h22L-31-41zm112 0L-60 92H-40L64-20l26 112h18L79-41Z',metal)+
      p('M-94-117L0-169 94-117Zm7 0h175V-16Q0 20-87-16Z',red)+
      p('M-87-92q83 18 175 0v43q-88 18-175 0z',cream)+text(0,-52,'WATER',30)+
      p('M96-84V92m11-178V92m-12-145h13M96-27h12M96-4h12m-12 22h12M96 44h12m-12 23h12');
    return p('M-142 90v-114h271V90Z','#eb87ac')+rect(-116,5,80,66,blue)+rect(38,5,71,66,blue)+
      rect(-25,0,49,90,'#416fad')+p('M-161-60h301l19 44h-342Z',cream)+
      repeat(5,i=>p('M'+(-158+i*63)+'-57h32l-1 38h-41Z',red,'stroke="none"'))+
      g('translate(0 -94) rotate(-8)',p('M-32-26L0 49 34-25Z','#ff9432')+c(0,-34,44,'#ffc8ee')+c(13,-72,12,red))+
      rect(-112,-55,220,42,gold,7)+text(0,-22,'SCOOP SHOP',28);
  }
  function scope(n) {
    const scene=repeat(3,i=>g('translate('+640*i+' 0)',rect(-1,0,642,421,blue)+clouds(91,115)+clouds(521,63)+
      p('M0 229l95-78 141 75 67-64 63 49 145-105 131 122v199H0Z','#409e82','stroke="none"')+
      p('M0 273Q167 218 309 262T641 245V426H0Z','#8fc72d','stroke="none"')+
      g('translate(320 210)',place(i))+p('M0 326l641-11v62L0 390Z','#727b85')+p('M0 352l640-9','none','stroke="#fff498" stroke-dasharray="35 28"')));
    return '<g class="pan" style="transform:translateX(-'+n*640+'px)">'+scene+'</g>'+
      p('M0 0H640V420H0ZM320 210m-205 0a205 205 0 1 0 410 0a205 205 0 1 0-410 0','#071d20','fill-rule="evenodd"')+
      c(320,210,193,'#a2ff691e').replace('<circle','<circle stroke="#f9ffcc" stroke-width="2"')+
      '<g stroke="#163337" stroke-width="2">'+p('M320 20v161m0 58v162M130 210h158m66 0h156M310 210h20m-10-10v20')+
      repeat(6,i=>p('M'+(159+i*20)+' 202v16m'+(214-i*0)+'-16v16'))+'</g>'+
      text(53,37,'REC',22,'#eefa92')+c(98,28,7,red)+text(580,393,'0'+(n+1)+'/03',22,'#e4ff87');
  }
  function pass(name,patch) {
    return rect(0,0,640,420,'#ffd56a')+p('M0 0h640v85H0Z',ink)+
      text(248,59,'SECTOR V    /    OPERATIVE',43,'#fff6c6')+text(563,59,'ID',45,gold)+
      rect(28,118,196,204,'#efefe1',4)+g('translate(126 219) scale(1.16)',badge(patch))+
      text(380,156,'CODE NAME',25)+text(426,227,name,Math.min(45,366/name.length))+
      p('M252 241H603M26 345H612')+
      text(390,291,'TREEHOUSE ACCESS',26)+text(452,321,'S  /  V     •     05',18)+
      repeat(40,i=>rect(36+i*7,359,1+(i*7)%4,35,ink).replace('rect','rect stroke="none"'))+
      g('rotate(-6 499 369)',rect(372,347,229,50,red,6)+text(486,386,'KIDS ONLY',36,'#ffeac8'));
  }
  return { stage, badge, gadget, ride, objective, place, poster, hangar, pass, bench, scope, rect, p, g, text, pen, dots };
})();
