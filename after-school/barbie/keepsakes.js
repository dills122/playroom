// Only this tab's craft selections. The pages still work if storage is unavailable.
const keepsakes = (() => {
  const colors = [['pink','#ff80cd'],['turquoise','#56dedd'],['lilac','#c797fc'],['lemon','#ffe853']]
  const palettes = [['#d82d84','#ffb1d7'],['#6f4dcc','#d7b4ff'],['#007e83','#67f4ea'],['#c74b0a','#ffd340']]
  const stickers = ['flower','sticker','heart','star','paw','cd']
  // Access storage inside the adapter. Reading the property itself can throw.
  const storage = {
    getItem:key => sessionStorage.getItem(key),
    setItem:(key,value) => sessionStorage.setItem(key,value),
    removeItem:key => sessionStorage.removeItem(key)
  }
  const titles = ['cd-title','photo-strip-title','paper-pocket-title']
  const seed = {top:0, skirt:1, cd:0, 'photo-strip':0, sticker:'', ...Object.fromEntries(titles.map(key=>[key,null]))}
  const slot = window.Playroom?.saveSlot?.('barbie.summer-04.crafts',seed,{
    storage,
    validate:data => ['top','skirt','cd','photo-strip'].every(k=>[0,1,2,3].includes(data[k])) &&
      (!data.sticker || stickers.includes(data.sticker)) &&
      titles.every(k=>data[k]===null || (typeof data[k]==='string' && data[k].length<=16))
  })
  const data = slot?.data ?? seed
  function write(key,value){
    data[key] = value
    return slot?.save() ?? false
  }
  // The bedroom and print shop share palette choices. Only a press writes one.
  const swatches = new Map()
  function palette(next,key,repaint){
    const host = next.closest('pr-sequence')
    const items = key==='top' || key==='skirt' ? colors : palettes
    host.options = {items,next,end:'wrap',initial:data[key]}
    host.addEventListener('pr-change', ({detail}) => repaint(write(key,detail.args[1])))
    swatches.set(key,host)
    return host
  }
  const saved = () => slot?.status==='saved' || slot?.status==='empty'
  // A successful refresh discards drafts. Keep a failed write in this document.
  function refresh(){
    if(saved()) slot.refresh()
    for(const [key,host] of swatches) host.controller?.select(data[key],{silent:true})
  }
  return {colors,palettes,data,write,saved,refresh,palette}
})()
