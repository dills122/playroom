/* Five saved choices form one field file. The hash also works across file:// pages
   and when site storage is blocked. Keep the alias out of the server's request. */
const Sector = (() => {
  const rooms=[
    ['lookout','Lookout','Lookout','Scout a meeting spot','Use the periscope to choose a rendezvous.'],
    ['command','Command center','Command','Pick an operation','Three calls came in while the grown-ups were at work.'],
    ['bunks','Crew quarters','Crew','Make an operative ID','Pick a patch and use a made-up name.'],
    ['hangar','Hangar','Hangar','Choose a ride','Check the flight line for a way out of here.'],
    ['workshop','2×4 workshop','Workshop','Build a gadget','Mix a tool with a power source.'],
    ['base','Secret basement','Field file','Your field file','Print it, save it or change any part of your plan.']
  ];
  const ops=[
    ['Deep Freeze','The ice pops are melting!','The freezer at the pool quit five minutes ago. Get the last box of cherry pops into cold storage before the wrappers fill with soup.','12 minutes','The lifeguard says the deep end is not an emergency freezer. Two insulated lunch bags have been secured. One smells faintly of tuna.','Pack the pops together, keep the bags in the shade and call ahead for space in the basement freezer. No eating the evidence.','The blue bag holds the box. The red bag holds the very last grape pop. Nobody has claimed it yet.'],
    ['Lunch Rush','A hundred lunches. One wrong bus.','The entire fifth grade’s field trip lunches are heading for the aquarium. The fifth grade is at the planetarium. Get those sandwiches back.','Before noon','A teacher swapped two boxes under the bus. The aquarium now has 100 bagged lunches and our class is holding 30 pounds of frozen fish.','Match the labels, send a runner to the meeting spot and trade the boxes. Keep the fish upright. The cardboard is getting soggy.','There is one carton of chocolate milk marked CLASSIFIED. It belongs to the bus driver.'],
    ['Extra Minute','Recess has gone missing.','The playground bell rang seven minutes early. Find the old clock and get those minutes back before the last bus leaves.','By 3:15','The playground clock is fast. The lunchroom clock is slow. The only witness is a second grader who measures time in jump-rope songs.','Compare the three clocks with the time on the weather radio. Bring a signed time sheet to the playground monitor.','Seven minutes is enough for one more round of four square. It is also exactly how long it takes to peel a stubborn orange.']
  ];
  const sites=[
    ['School roof','North · 320 yards','Look for the red roof and the clock. The flagpole casts a long shadow across the west side at three o’clock.','Meet by the school clock.'],
    ['Water tower','East · 610 yards','You can spot the big red tank from every block in town. The safest place to meet is the bench at its base.','Meet at the bench below the tank.'],
    ['Scoop Shop','West · 155 yards','The cone on the roof points straight at the park. A table behind the striped awning has a clear view of the whole street.','Meet under the striped awning.']
  ];
  const rides=[
    ['Wagon Rocket','Ground crew','A little red wagon with a vacuum motor and two sets of go-kart wheels. It fits through a garden gate, provided the gate is open.','4 wheels · 2 seats'],
    ['Popsicle Prop','Air crew','A balsa glider with an old desk fan for a propeller. There’s a snack compartment under the left wing to keep the wings level.','1 propeller · 1 seat'],
    ['Tubmarine','Water crew','A cast-iron bathtub, a bike pump and two snorkels. The original rubber stopper is still the most important part.','3 portholes · 3 seats']
  ];
  const tips=[['Plunger','Pulls distant objects closer with a rubber cup.'],['Taffy','Spools a stretchy line across wide gaps.'],['Beacon','Sends a bright signal to the rest of the crew.']];
  const motors=[['Turbo','Leaf blower'],['Pedal','Bicycle crank'],['Pickle','Pickle battery']];
  const gear=(a,b)=>motors[b][0]+' '+tips[a][0];
  const patches=['Bolt','Glider','Star','Diamond','Crown'];
  const clean=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9 -]/g,'').replace(/\s+/g,' ').trim().slice(0,14);
  const defaults={command:0,lookout:0,hangar:0,bunks:['AGENT PICKLE',0],workshop:[0,0]};
  const valid=(n,max=3)=>Number.isInteger(n)&&n>=0&&n<max;
  function normalize(value) {
    const out={};
    if(!value || typeof value!=='object')return out;
    for (const key of ['command','lookout','hangar']) if(valid(value[key]))out[key]=value[key];
    const {bunks,workshop}=value;
    if(Array.isArray(bunks)&&clean(bunks[0])&&valid(bunks[1],5)) out.bunks=[clean(bunks[0]),bunks[1]];
    if(Array.isArray(workshop)&&valid(workshop[0])&&valid(workshop[1]))out.workshop=workshop.slice(0,2);
    return out;
  }
  // One record across all eight pages. A zero is a real choice. Older saves
  // omit unfilled rooms, so allow both missing and nullable entries.
  const key='sv.fieldfile.1';
  const fields=Object.keys(defaults);
  const seed=Object.fromEntries(fields.map(id=>[id,null]));
  const slot=window.Playroom?.saveSlot?.(key,seed,{ latest:fields });
  let memory=!slot || slot.status==='memory' || location.protocol==='file:';
  function load() {
    const payload=new URLSearchParams(location.hash.slice(1)).get('kit');
    if(payload) {
      try {
        const imported=normalize(JSON.parse(payload));
        memory=true;
        if(imported.bunks) imported.bunks[0]=clean(Transit.session.get('alias') || '') || defaults.bunks[0];
        return imported;
      } catch {}
    }
    return normalize(slot?.data);
  }
  let data=load();
  // A copied fallback link should never carry a child's typed name.
  function tag() {
    if(!memory) return '';
    const copy={...data};
    if(copy.bunks) copy.bunks=[defaults.bunks[0],copy.bunks[1]];
    return '#kit='+encodeURIComponent(JSON.stringify(copy));
  }
  function nextRoom(current) {
    const floor=rooms.findIndex(([id])=>id===current);
    const order=[...rooms.slice(floor+1,5),...rooms.slice(0,Math.max(0,floor))];
    return order.find(([id])=>!Object.hasOwn(data,id));
  }
  function linkState() {
    document.querySelectorAll('a[data-trip]').forEach(a=>{
      if(a.hasAttribute('href'))a.hash=tag();
    });
  }
  function save(next) {
    data=normalize({...data,...next});
    if(!memory) {
      Object.assign(slot.data,seed,data);
      if(slot.save()) data=normalize(slot.data);
      else memory=true;
    }
    if(memory && data.bunks) Transit.session.set('alias',data.bunks[0]);
    if(memory) {
      try {history.replaceState(history.state,'',tag())} catch {}
    }
    linkState();
    return data;
  }
  function label(k,x){
    switch(k) {
      case 'lookout':return sites[x][0];
      case 'command':return ops[x][0];
      case 'hangar':return rides[x][0];
      case 'bunks':return x[0];
      case 'workshop':return gear(...x);
    }
  }
  function sync() {
    if(!memory && slot.refresh()) data=normalize(slot.data);
  }
  return {rooms,ops,sites,rides,tips,motors,gear,patches,clean,defaults,get data(){return data},get count(){return Object.keys(data).length},nextRoom,tag,save,linkState,label,sync};
})();
