// Only this tab's craft selections. The pages still work if storage is unavailable.
const keepsakes = (() => {
  const colors = [['pink','#ff80cd'],['turquoise','#56dedd'],['lilac','#c797fc'],['lemon','#ffe853']]
  const palettes = [['#d82d84','#ffb1d7'],['#6f4dcc','#d7b4ff'],['#007e83','#67f4ea'],['#c74b0a','#ffd340']]
  const stickers = ['flower','sticker','heart','star','paw','cd']
  const key = 'barbie.summer-04.'
  const temporary = new Map()
  function read(name,fallback){
    if(temporary.has(name)) return temporary.get(name)
    try { return sessionStorage.getItem(key+name) ?? fallback }
    catch { return fallback }
  }
  function write(name,value){
    try {
      sessionStorage.setItem(key+name,String(value))
      temporary.delete(name)
      return true
    } catch {
      temporary.set(name,String(value))
      return false
    }
  }
  function color(name,fallback=0){
    const value = Number(read(name,fallback))
    return [0,1,2,3].includes(value) ? value : fallback
  }
  function sticker(){
    const value = read('sticker','')
    return stickers.includes(value) ? value : ''
  }
  return {colors,palettes,read,write,color,sticker}
})()
