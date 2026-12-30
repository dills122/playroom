// All illustrated starters use the same editable layers as a wireframe.
function illustratedStarters(bay) {
  const ink = '#26285d'
  const star = '<path d="M0-31L8-9L32-6L13 9L20 32L0 18L-20 32L-13 9L-32-6L-8-9Z"/>'
  const cloud = `<path d="M23 74C-8 76-2 27 30 36C27 0 84-13 93 27C112 7 142 26 140 43C176 36 184 76 151 74Z"/>`
  const radio = `<g stroke="${ink}" stroke-width="6">
    <path d="M180 84L280 8" stroke-width="8"/><circle cx="280" cy="10" r="10" fill="#f66686"/>
    <path d="M70 75V42Q70 26 86 26H214Q230 26 230 42V75H210V48H90V75Z" fill="#8ff4e9"/>
    <rect x="10" y="78" width="280" height="170" rx="37" fill="#ac3e73"/>
    <rect x="10" y="62" width="280" height="170" rx="37" fill="#ff7e8c"/>
    <path d="M22 105Q22 76 54 75H246" stroke="#ffc3ad" stroke-width="8"/>
    <circle cx="86" cy="151" r="59" fill="#843d75"/>
    <circle cx="86" cy="145" r="56" fill="#464888"/>
    <circle cx="86" cy="145" r="42" fill="#8ed9ff"/>
    <g transform="translate(86 145)" fill="#ffe56c" stroke-width="4">${star}</g>
    <rect x="157" y="93" width="113" height="58" rx="13" fill="#c9fff2"/>
    <path d="M169 128L177 128L183 111L195 138L207 111L219 132L232 104L240 129H258" fill="none" stroke="#3d658d" stroke-width="5"/>
    <circle cx="183" cy="186" r="21" fill="#ffda65"/><circle cx="240" cy="186" r="21" fill="#ffda65"/>
    <path d="M183 186L190 173M240 186L250 196"/>
  </g>`
  const stops = [
    { id: 'studio', kind: 'room', title: 'On Air', text: 'You’re live on Cloud Nine FM! Today’s forecast is part sunshine, part confetti.', next: 'mail' },
    { id: 'mail', kind: 'dialog', title: 'Fan Mail', text: 'Dear DJ, could you turn the volume down? We’re trying to nap. Love, the moon.' },
    { id: 'sky', kind: 'activity', title: 'Weather', text: 'A parade of shooting stars is expected just after sunset. Bring a wish.' },
  ]
  function frame(w, h, spots) {
    const cloudBank = Array.from({length: 7}, (_, i) =>
      `<g transform="translate(${i*w/6 - 100} ${h-105 - 22*(i%2)}) scale(1.65)">${cloud}</g>`).join('')
    const sky = `<rect width="${w}" height="${h}" fill="#9e86e4" stroke="none"/>
      <ellipse cx="${w/2}" cy="${h/2}" rx="${w*.44}" ry="${h*.43}" fill="#bea6ff" stroke="#eadbff" stroke-width="4" stroke-dasharray="8 12"/>
      <g stroke="#7162bd" stroke-width="4" fill="#ffe16a">
        <g transform="translate(43 72) scale(.55)">${star}</g>
        <g transform="translate(${w-64} ${h/2 + 25}) scale(.88)">${star}</g>
        <g transform="translate(56 ${h*.67}) scale(.76)">${star}</g>
      </g><g fill="#fff5d6" stroke="#8065be" stroke-width="3">${cloudBank}</g>`
    const buttons = spots.map(([x,y], i) => ({
      type:'control', key:stops[i].id, label:stops[i].title, destination:stops[i].id,
      x,y, width:180, height:86, shape:'ellipse', bare:true,
      svg: `<g transform="translate(4 4)" fill="${['#ffdf77','#fff7fc','#adf4ff'][i]}" stroke="${ink}" stroke-width="5">${cloud}</g>`,
      caption:stops[i].title, captionY:53, fontSize:25, bind:{dy: i%2 ? [-16,16] : [16,-16]},
    }))
    const cables = buttons.map(b=>({
      type:'connector', key:'lead-'+b.key, label:'Wire to '+b.label, from:'radio', to:b.key,
      kind:'cable', stroke:7, sag:64,
    }))
    return {width:w, height:h, layers:[
      {type:'art',key:'clouds',label:'Cloud bank',width:w,height:h,x:w/2,y:h/2,svg:sky,locked:true},
      ...cables,
      {type:'art',key:'radio',label:'Radio',x:w/2,y:h/2-18,width:300,height:260,svg:radio,bind:{angle:[-5,5]}},
      ...buttons,
    ]}
  }
  return {
    'bubble-bay': { project:bay, icon:'../../../starters/bubble-bay/pip.svg' },
    'cloud-nine': {
      icon:'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 260" fill="none" stroke-linecap="round">${radio}</svg>`),
      project:{
        format:'playroom-connected', version:1, title:'Cloud Nine', parameter:'Frequency', value:38,
        wide:frame(800,540,[[125,164],[665,141],[407,428]]),
        tall:frame(460,680,[[117,102],[344,111],[204,548]]),
        destinations:stops
      },
    },
  }
}
