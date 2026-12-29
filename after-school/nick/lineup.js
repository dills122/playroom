const shows = [
  ['fin','Fin & the Fins','#f05d9f','A surf cat who’s allergic to water. Great plan, Fin.','Slime Surf!','Ride a monster wave through the goo lagoon.'],
  ['toast','Totally Toast','#53efff','A slice of toast gets a job at the butter factory.','Breakfast Breakout','Get Toast out before the bell rings!','The toaster has 8 slots. Each holds two slices. How many fit?', ['16 slices','12 slices'],0],
  ['pip','Pond Patrol','#fa8330','Pip patrols the pond with a flyswatter and a very big tongue.','Fly Pie','Catch the flies before they eat your lunch.','Pip caught six flies. Half flew away. How many are left?', ['Four','Three'],1],
  ['rock','Star Power','#ae88ff','Rock wants to be a pop star. His band wants him to take lessons.','Backstage Pass','Crack the secret code and meet the band.','Finish the pass number. 2, 4, 8, 16…', ['32','28'],0],
  ['egg','Ham Radio','#aaff35','Nobody knows why a pig has a talk show. Nobody can turn it off.','Mystery Caller','Help Ham figure out who’s on the line.','“I am full of holes but I hold water.” Who’s calling?', ['A colander','A sponge'],1],
  ['luna','Luna’s Locker','#60dbff','Luna finds a tiny city in her school locker. Rent is two pencils.','Locker Shock','Find the lost combination before gym class.','Which locker number reads the same backwards?', ['707','770'],0],
  ['bot','Bolt Brothers','#fe965c','Two tin cans and one working brain between them.','Short Circuit','Fix the wires before the twins run out of juice.','The wires go red, blue, blue, red, blue… What’s next?', ['Red','Blue'],1],
  ['zap','Zap After Dark','#fcfa33','A ghost is spooked by the family that moved into his closet.','Shadow Show','Shine a light on a spooky secret.','Which can Zap see right through?', ['A window','A mirror'],0],
  ['mint','King of Cool','#ff6dbe','Mint has the fanciest crown in the freezer aisle.','Deep Freeze','Save the ice cream from a sticky end.','Where will the king’s ice cream melt fastest?', ['A cooler','The sidewalk in July'],1]
].map(([id,name,color,blurb,title,info,question,options,answer],i)=>({id,name,color,blurb,title,info,question,options,answer,time:(3+Math.floor(i/2))+(i%2?':30':':00')+' PM'}))
if (typeof module !== "undefined") module.exports = shows
