const {boot,ok,R,sleep,near}=require('./lib');
const file=(name,obj)=>({name,text:()=>Promise.resolve(typeof obj==='string'?obj:JSON.stringify(obj))});
const openVia=async(t,f)=>{const i=t.$('#openProj');Object.defineProperty(i,'files',{value:[f],configurable:true});i.dispatchEvent(new t.w.Event('change',{bubbles:true}));await sleep(80);};
const toast=t=>({text:t.$('#toast').textContent,err:/err/.test(t.$('#toast').className)});
// a stand-in for the window that opened the page: it keeps what is posted to it
const hostWin=()=>{const h={got:[],closed:false};h.postMessage=(m,origin)=>h.got.push({m:JSON.parse(JSON.stringify(m)),origin});return h;};
const post=(t,data,origin,source)=>{const ev=new t.w.Event('message');
  Object.defineProperty(ev,'data',{value:data});Object.defineProperty(ev,'origin',{value:origin});Object.defineProperty(ev,'source',{value:source});
  t.w.dispatchEvent(ev);};
const SG='https://site-genie.web.app';
(async()=>{
// ================= a hand-off opened as a file =================
const t=await boot();
const L=t.ftLL,ring=(x0,y0,x1,y1)=>[L(x0,y0),L(x1,y0),L(x1,y1),L(x0,y1),L(x0,y0)];
// two parcels side by side, 200 x 300 ft and 150 x 300 ft = 105,000 sf; one public street with {lat,lng} points, one private drive
const handoff=()=>({kind:'site-handoff',version:1,from:'Site Genie',name:'Elm Street study A',ref:'plan_41c2/scn_a',
  site:{type:'FeatureCollection',features:[
    {type:'Feature',properties:{ADDRESS:'12 Elm St',apn:'001-02',__pid:'x',nested:{a:1}},geometry:{type:'Polygon',coordinates:[ring(-200,-150,0,150)]}},
    {type:'Feature',properties:{ADDRESS:'14 Elm St'},geometry:{type:'Polygon',coordinates:[ring(0,-150,150,150)]}}]},
  roads:[{id:'rd_1a',kind:'public',widthFt:30,points:[{lng:L(-200,0)[0],lat:L(-200,0)[1]},{lng:L(150,0)[0],lat:L(150,0)[1]}]},
         {id:'rd_2b',kind:'private',points:[L(-100,0),L(-100,140)]}],
  rules:{setbackFt:15,roadSetbackFt:25,frontYardFt:35,rearYardFt:40,minLotSf:9000,minLotWidthFt:75,stallsPerApartment:1.5,sideYardFt:null,somethingElse:7}});
ok(t.$('#hoBox').hidden,'with no hand-off open, the Export tab says nothing about sending a plan back');
await openVia(t,file('elm.json',handoff()));
let p=t.proj();
ok(p.parcels.features.length===2&&p.selected.length===2&&p.carved.length===0,'a hand-off file opens with both of its parcels picked as the site');
ok(near(t.num(t.stat('Site area').s),105000,150),'the site is the two parcels together, 105,000 sf ('+t.stat('Site area').s+')');
ok(p.parcels.features[0].properties.ADDRESS==='12 Elm St'&&p.parcels.features[0].properties.apn==='001-02'&&!('nested' in p.parcels.features[0].properties)&&p.parcels.features[0].properties.__pid==='h1','each parcel keeps its plain labels and nothing else');
ok(p.roads.length===2&&p.roads[0].name==='Street 1'&&p.roads[0].width===30&&p.roads[0].pub===true&&p.roads[0].ref==='rd_1a','the public street comes in at its own width and keeps the id it had there');
ok(p.roads[1].name==='Drive 1'&&p.roads[1].width===24&&!p.roads[1].pub&&p.roads[1].pts.length===2,'a private drive with no width given is drawn at 24 ft');
ok(near(t.toFt(p.roads[0].pts[1])[0],150,0.01)&&near(t.toFt(p.roads[0].pts[1])[1],0,0.01),'points written as {lat, lng} land in the same place as [lng, lat] ones');
ok(p.set.setback===15&&p.set.setRoad===25&&p.set.yFront===35&&p.set.yRear===40&&p.set.lotMin===9000&&p.set.lotW===75&&p.set.parkApt===1.5,'the rules it knows fill in the settings');
ok(p.set.sep===10&&p.set.parkRes===2&&t.$('#sSetback').value==='15','a rule it does not know leaves that setting as it was, and the Check tab shows the new numbers');
ok(p.sheet.title==='Elm Street study A'&&/Elm Street study A/.test(t.$('#projName').textContent),'the project takes the name of the study');
ok(p.handoff&&p.handoff.from==='Site Genie'&&p.handoff.ref==='plan_41c2/scn_a'&&p.handoff.origin==='','the project remembers where it came from; a file gives it nowhere to send to');
let ts=toast(t);
ok(!ts.err&&/Opened "Elm Street study A" from Site Genie: 2 parcels, 2 streets, 7 settings filled in/.test(ts.text),'a message says what was opened ('+ts.text+')');
ok(!t.$('#hoBox').hidden&&t.$('#hoHead').textContent==='Back to Site Genie'&&t.$('#hoSend').hidden&&/Save a file to take back to Site Genie/.test(t.$('#hoSave').textContent),'the Export tab offers a file to take back; Send is hidden when no page is waiting');

// ---- sketch something, then make the file to take back
t.tab('build');t.click(t.$('.typebtn[data-type="apt"]'));t.set('#tW','60');t.set('#tD','60');t.set('#tSt','3');t.set('#tRot','0');
t.placeAt(60,-90);     // inside the site
t.placeAt(140,-100);   // across the east property line
t.click(t.$('#hoSave'));
let back=JSON.parse(t.dl['site-plan-return.json']);
ok(back.kind==='site-plan-return'&&back.version===1&&back.ref==='plan_41c2/scn_a'&&back.name==='Elm Street study A'&&!isNaN(Date.parse(back.generated)),'the file to take back carries the same reference it came with');
ok(near(back.summary.siteSf,105000,150)&&back.summary.buildings===2&&back.summary.footprintSf===7200&&back.summary.floorAreaSf===21600&&back.summary.units>0&&back.summary.stallsRequired>0&&back.summary.stallsProvided===0,'with the plan\'s figures: site, buildings, floor area, homes and parking ('+JSON.stringify(back.summary)+')');
ok(back.summary.imperviousSf>=7000&&near(back.summary.greenSf+back.summary.imperviousSf,back.summary.siteSf,3700)&&near(back.summary.greenPct,back.summary.greenSf/back.summary.siteSf*100,0.1)&&back.summary.greenPct===t.num(t.stat('Green space').v),'and how much of the site is paved or built on and how much is left green, as the panel shows it ('+back.summary.greenPct+'%)');
ok(back.checks.length>=1&&back.checks.some(c=>c.issues.some(m=>/outside the site/.test(m)))&&back.summary.issues>=1,'and what the checks found: the building over the property line is named ('+back.checks.map(c=>c.building).join(', ')+')');
ok(back.plan.type==='FeatureCollection'&&back.plan.features.filter(f=>f.properties.kind==='building').length===2&&back.plan.features.some(f=>f.properties.kind==='site_boundary'),'and the whole plan as GeoJSON');
ok(back.roads.length===2&&back.roads[0].id==='rd_1a'&&back.roads[0].kind==='public'&&back.roads[1].id==='rd_2b'&&back.roads[1].kind==='private'&&back.roads[0].points.length===2,'its streets go back under the ids they came with');

// ---- a project saved from a hand-off keeps it; a project file never brings a place to send to
const saved=t.proj();saved.handoff.origin='https://elsewhere.example';
t.click(t.$('#newBtn'));
ok(t.$('#hoBox').hidden&&!t.proj().handoff,'a new project has no hand-off');
await openVia(t,file('saved.json',saved));
ok(!t.$('#hoBox').hidden&&t.proj().handoff.ref==='plan_41c2/scn_a'&&t.proj().handoff.origin==='','opening the saved project brings the hand-off back, without an address written into the file');

// ---- hand-offs that cannot be used are refused, and the plan on screen is left alone
const before=JSON.stringify(t.proj().buildings);
const bad=async(change,re,what)=>{const h=handoff();change(h);await openVia(t,file('bad.json',h));const s=toast(t);
  ok(s.err&&re.test(s.text)&&JSON.stringify(t.proj().buildings)===before,what+' ('+s.text+')');};
await bad(h=>{h.version=2;},/newer version/,'one written for a newer version is refused');
await bad(h=>{delete h.version;},/which version/,'one with no version is refused');
await bad(h=>{h.site.features[0].geometry.coordinates[0][1]=[500,10];},/not a longitude and latitude/,'a point off the globe is refused');
await bad(h=>{h.site.features[0].geometry.coordinates[0][2]=['a','b'];},/not a longitude and latitude/,'a point that is not numbers is refused');
await bad(h=>{h.site={type:'LineString',coordinates:[L(0,0),L(10,10)]};},/not a polygon/,'a site that is a line is refused');
await bad(h=>{h.site={type:'FeatureCollection',features:[]};},/no site outline/,'a site with no parcels is refused');
await bad(h=>{h.site.features[1].geometry.coordinates=[[L(0,0),L(0,0.001),L(0,0),L(0,0)]];},/encloses no land/,'an outline with no area is refused');
await bad(h=>{h.site.features[1].geometry.coordinates=[[[10,10],[10.01,10],[10.01,10.01],[10,10]]];},/too far apart/,'parcels a thousand miles apart are refused');
await bad(h=>{h.roads[0].points=[L(0,0)];},/street 1 in it needs between 2 and 500 points/,'a street of one point is refused');
await bad(h=>{h.roads[1].widthFt=2;},/street 2 in it has a width/,'a street 2 ft wide is refused');
await bad(h=>{h.roads[1].kind='highway';},/neither public nor private/,'a street of an unknown kind is refused');
await bad(h=>{h.rules.setbackFt=-5;},/rule "setbackFt"/,'a negative setback is refused');
await bad(h=>{h.rules.minLotSf='9000';},/rule "minLotSf"/,'a rule written as text is refused');
// names are plain text
{const h=handoff();h.name='<img src=x onerror=1>Corner lot';h.from='Site <b>Genie</b>';await openVia(t,file('n.json',h));
 ok(!/[<>]/.test(t.proj().sheet.title)&&!/[<>]/.test(t.$('#hoHead').textContent)&&t.$('#hoBox').querySelectorAll('img,b').length===0,'angle brackets in a name are dropped; names are shown as text ('+t.proj().sheet.title+')');}
// a single polygon with no streets and no rules is enough
{const h={kind:'site-handoff',version:1,site:{type:'Polygon',coordinates:[ring(-50,-50,50,50)]}};await openVia(t,file('min.json',h));const s=toast(t);
 ok(!s.err&&/Opened a site from another program: 1 parcel\./.test(s.text)&&t.proj().roads.length===0&&near(t.num(t.stat('Site area').s),10000,30)&&t.$('#hoHead').textContent==='Back to another program','the least a hand-off can hold is one outline ('+s.text+')');}
ok(t.errors.length===0,'no page errors ('+t.errors.join('; ')+')');

// ================= a hand-off sent by the page that opened this one =================
const host=hostWin();
const u=await boot({before:w=>{Object.defineProperty(w,'opener',{value:host,configurable:true});}});
await sleep(20);
ok(host.got.length===1&&host.got[0].m.kind==='site-handoff-ready'&&host.got[0].m.version===1&&host.got[0].origin==='*','opened from another page, it tells that page it is ready (and nothing else)');
const L2=u.ftLL,ring2=(x0,y0,x1,y1)=>[L2(x0,y0),L2(x1,y0),L2(x1,y1),L2(x0,y1),L2(x0,y0)];
const h2=()=>({kind:'site-handoff',version:1,from:'Site Genie',name:'Mill Road',ref:'plan_9',site:{type:'Polygon',coordinates:[ring2(-100,-100,100,100)]},rules:{setbackFt:20}});
let asked=[];u.w.confirm=q=>{asked.push(q);return false;};
// from some other window: ignored
post(u,h2(),SG,hostWin());
ok(!u.proj().handoff&&host.got.length===1&&asked.length===0,'a site sent by any window other than the one that opened the page is ignored');
// from the opener, at Site Genie's address: opens with no question
post(u,h2(),SG,host);
ok(u.proj().handoff&&u.proj().handoff.origin===SG&&u.proj().sheet.title==='Mill Road'&&u.proj().set.setback===20&&asked.length===0,'a site sent from Site Genie opens straight away');
ok(host.got.length===2&&host.got[1].m.kind==='site-handoff-opened'&&host.got[1].m.ref==='plan_9'&&host.got[1].origin===SG,'and Site Genie is told it opened');
ok(u.$('#start').hidden,'the start screen steps aside for it');
ok(!u.$('#hoSend').hidden&&/Send the plan back to Site Genie/.test(u.$('#hoSend').textContent)&&u.$('#hoNote').textContent.indexOf(SG)>=0,'the Export tab now offers to send the plan back, and says where to');
u.tab('build');u.click(u.$('.typebtn[data-type="sf"]'));u.placeAt(0,0);
u.click(u.$('#hoSend'));
const sent=host.got[host.got.length-1];
ok(sent.m.kind==='site-plan-return'&&sent.m.ref==='plan_9'&&sent.origin===SG&&sent.m.summary.buildings===1&&sent.m.plan.features.some(f=>f.properties.kind==='building'),'Send posts the plan to that address and no other');
ok(/sent back to Site Genie/.test(toast(u).text),'and says so');
// a bad hand-off by message: an error on screen and an answer to the sender
{const b=h2();b.site.coordinates=[[L2(0,0),L2(1,1)]];const n=host.got.length;post(u,b,SG,host);
 ok(toast(u).err&&host.got.length===n+1&&host.got[n].m.kind==='site-handoff-error'&&/three corners/.test(host.got[n].m.message)&&u.proj().sheet.title==='Mill Road','a hand-off that cannot be read is answered with the reason, and the plan stays');}
// an address this page does not know: the person is asked first
{const n=host.got.length;post(u,Object.assign(h2(),{name:'From elsewhere'}),'https://elsewhere.example',host);
 ok(asked.length===1&&/https:\/\/elsewhere\.example/.test(asked[0])&&u.proj().sheet.title==='Mill Road'&&host.got[n].m.kind==='site-handoff-error'&&/declined/.test(host.got[n].m.message),'a page at an unknown address has to be allowed by the person; saying no leaves the plan alone');
 u.w.confirm=q=>{asked.push(q);return true;};post(u,Object.assign(h2(),{name:'From elsewhere'}),'https://elsewhere.example',host);
 ok(asked.length===2&&u.proj().sheet.title==='From elsewhere'&&u.proj().handoff.origin==='https://elsewhere.example','saying yes opens it');}
// a local test server needs no question; an address that is not a web address is ignored
{const n=asked.length;post(u,Object.assign(h2(),{name:'Local'}),'http://localhost:5173',host);ok(asked.length===n&&u.proj().sheet.title==='Local','a page on this computer (localhost) opens without a question');
 const g=host.got.length;post(u,Object.assign(h2(),{name:'Odd'}),'null',host);post(u,Object.assign(h2(),{name:'Odd'}),'file://',host);ok(u.proj().sheet.title==='Local'&&host.got.length===g,'a sender with no web address is ignored');}
// other messages are none of its business
{const g=host.got.length;post(u,{kind:'something-else'},SG,host);post(u,'site-handoff',SG,host);post(u,null,SG,host);ok(host.got.length===g&&u.proj().sheet.title==='Local','messages that are not hand-offs are left alone');}
// the page that sent it has gone
host.closed=true;{const g=host.got.length;u.click(u.$('#hoSend'));ok(host.got.length===g&&toast(u).err&&/no longer open/.test(toast(u).text),'if that page has been closed, Send says to save a file instead');}
ok(u.errors.length===0,'no page errors ('+u.errors.join('; ')+')');
console.log('\n'+R.pass+' passed, '+R.fails.length+' failed');R.fails.forEach(f=>console.log(' - '+f));process.exit(R.fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
