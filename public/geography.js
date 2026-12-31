export const sites=[
 {x:-731,y:-46,w:232,h:129,title:'Warung',side:1},
 {x:-10,y:-104,w:256,h:118,title:'Pos Ronda',side:-1},
 {x:596,y:466,w:230,h:154,title:'Rumahku',side:1},
 {x:764,y:-191,w:244,h:155,title:'Minimarket',side:-1},
 {x:-496,y:-442,w:254,h:148,title:'Butik',side:1},
 {x:352,y:-435,w:262,h:144,title:'Griya Perabot',side:1},
 {x:-816,y:438,w:250,h:144,title:'Rumah Teman',side:1},
 {x:185,y:495,w:224,h:126,title:'Kafe',side:1},
 {x:-205,y:438,w:250,h:144,title:'Kos Sore',side:1}
]
export const worldPlots=[[-940,-716],[-670,-716],[353,-718],[642,-718],[730,618]]
export const worldStream=y=>y<120
 ?-280+38*Math.sin((120-y)/130)
 :-280-270*Math.tanh((y-120)/255)
export const worldRoads=[
 [-1500,40,1500,40],[-1500,-325,1500,-325],
 [-1500,550,1500,550],[10,-325,10,550],
 [-1050,-790,-1050,550],[1030,-325,1030,830],
 [355,40,355,550],[-555,40,-555,120,-30,120],
 [-731,40,-731,260,-1050,260],[764,-325,1010,-325]
]
export const fishingBanks=[[-198,-650,'Hulu'],[-158,-65,'Pos ronda'],[-652,680,'Hilir']]
export const worldBridges=[-325,80,550]
export const bridgeHalf=y=>y===80?80:48

export const lanterns=[[-449,-48],[275,-48],[445,215],[-535,-48],[-150,-415],[920,155],[105,330]]
// The window renderer keeps coordinates only, never the world canvas.
export const trees=[]
