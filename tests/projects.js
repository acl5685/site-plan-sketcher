const {boot,ok,R,sleep}=require('./lib');
const file=(name,obj)=>({name,text:()=>Promise.resolve(JSON.stringify(obj))});
(async()=>{
let t=await boot({keepStart:true});
t.w.confirm=()=>true;
const cards=(T)=>(T||t).$$('#stList .st-card').map(c=>({name:c.querySelector('b').textContent,on:c.classList.contains('on'),line:c.querySelector('.note').textContent}));
const names=(T)=>cards(T).map(c=>c.name).join(' | ');
const openCard=(name,T)=>(T||t).click((T||t).$$('#stList .st-open').find(b=>b.querySelector('b').textContent===name));
const act=(name,what)=>t.click(t.$$('#stList .st-card').find(c=>c.querySelector('b').textContent===name).querySelector('[data-pj="'+what+'"]'));
const loadParcels=async(T)=>{T=T||t;T.$('#svcUrl').value='https://svc.test/arcgis/rest/services/P/MapServer';T.click(T.$('#loadBtn'));await sleep(40);};
const house=(x,y)=>{t.tab('build');t.click(t.$('.typebtn[data-type="sf"]'));t.placeAt(x,y);t.tool('select');};
const stored=(T)=>{T=T||t;const o={};for(let i=0;i<T.w.localStorage.length;i++){const k=T.w.localStorage.key(i);o[k]=T.w.localStorage.getItem(k);}return o;};
const head=(T)=>(T||t).$('#projName').textContent;
const idx=()=>JSON.parse(t.w.localStorage.getItem('sitePlanSketcher.projects.v1'));
const rec=name=>{const e=idx().items.find(x=>x.name===name);return e?JSON.parse(t.w.localStorage.getItem('sitePlanSketcher.p.'+e.id)):null;};

// ---- the first visit: a start screen, with the example behind it
ok(!t.$('#start').hidden&&t.$('#startTitle').textContent==='Site Plan Sketcher','the start screen is up when the page opens');
ok(!!t.$('#stName')&&!!t.$('#stNew')&&/No saved projects yet/.test(t.$('#stList').textContent)&&cards().length===0,'it offers a new project, and says there are no saved projects yet');
ok(head()==='Example site'&&t.$('#stClose').textContent==='Look at the example site'&&!t.$('#banner').hidden,'the example site is behind it, and the close button says so');
t.key('Escape');ok(t.$('#start').hidden,'Escape closes it');
t.click(t.$('#projBtn'));ok(!t.$('#start').hidden,'the Projects button brings it back');

// ---- a new project, with a name
t.set('#stName','Maple Court');t.click(t.$('#stNew'));
ok(t.$('#start').hidden&&head()==='Maple Court'&&t.proj().buildings.length===0&&t.$('#banner').hidden,'New project with a name starts an empty plan under that name');
t.click(t.$('#projBtn'));
ok(cards().length===1&&cards()[0].name==='Maple Court'&&cards()[0].on&&/open now/.test(t.$('#stList').textContent),'it is listed at once, marked as the one that is open');
ok(t.$('#stClose').textContent==='Back to Maple Court','and the close button goes back to it');
t.click(t.$('#stClose'));
await loadParcels();t.pick(t.row(0,[0,1,2,3]));house(-200,-150);house(-100,-150);
await sleep(800);
ok(rec('Maple Court')&&rec('Maple Court').plan.buildings.length===2&&rec('Maple Court').plan.selected.length===4,'the project saves itself a moment after each change');
t.click(t.$('#projBtn'));
ok(/1\.4 ac · 2 buildings · 2 homes · edited /.test(cards()[0].line),'its card shows what is in it and when it was edited ('+cards()[0].line+')');
// while the start screen is up, keys do not reach the plan
t.key('z',{ctrlKey:true});t.key('Delete');t.click(t.$('#stClose'));
ok(t.proj().buildings.length===2,'with the start screen up, Ctrl+Z and Delete do not touch the plan behind it');

// ---- New project on the top bar: nothing is erased
t.click(t.$('#newBtn'));
ok(t.proj().buildings.length===0&&t.proj().selected.length===0&&/"Maple Court" is saved under Projects/.test(t.$('#toast').textContent)&&head()==='New project, not named yet','New project starts an empty plan and says the old one is saved');
t.click(t.$('#projBtn'));ok(names()==='Maple Court'&&!cards()[0].on,'an empty project with no name is not listed yet');t.click(t.$('#stClose'));
t.click(t.$('#undoBtn'));ok(t.proj().buildings.length===0,'Undo does not pull the other project in');
t.pick(t.row(1,[0,1]));house(-250,0);
ok(head()==='Untitled project 1','once something is in it, it becomes Untitled project 1');
await sleep(800);
t.click(t.$('#projBtn'));
ok(names()==='Untitled project 1 | Maple Court'&&cards()[0].on,'and is listed first, as the one that is open ('+names()+')');

// ---- click a saved project to open it
openCard('Maple Court');
ok(t.$('#start').hidden&&head()==='Maple Court'&&t.proj().buildings.length===2&&t.proj().selected.length===4,'clicking Maple Court opens it as it was left: 2 buildings on 4 parcels');
ok(rec('Untitled project 1').plan.buildings.length===1&&rec('Untitled project 1').plan.selected.length===2,'and the project that was open was stored on the way out');
t.click(t.$('#undoBtn'));ok(t.proj().buildings.length===2,'Undo starts afresh in the project just opened');

// ---- layouts belong to the project
t.tab('layouts');t.set('#lyName','Option A');t.click(t.$('#lySave'));
ok(t.$$('#lyList .card').length===1,'a layout saved in Maple Court');
t.click(t.$('#projBtn'));openCard('Untitled project 1');t.tab('layouts');
ok(t.$$('#lyList .card').length===0&&t.proj().buildings.length===1,'is not among the layouts of another project');
t.click(t.$('#projBtn'));openCard('Maple Court');t.tab('layouts');
ok(t.$$('#lyList .card').length===1&&/Option A/.test(t.$('#lyList').textContent),'and is there again when Maple Court is opened');

// ---- rename, duplicate, download, delete
t.click(t.$('#projBtn'));t.w.prompt=()=>'Orchard Lane';act('Maple Court','rename');
ok(names()==='Orchard Lane | Untitled project 1'&&head()==='Orchard Lane','Rename changes the name in the list and in the header');
act('Orchard Lane','dup');
ok(cards().length===3&&cards().some(c=>c.name==='Orchard Lane copy'&&!c.on),'Duplicate makes a copy ('+names()+')');
act('Orchard Lane copy','dl');
ok(JSON.parse(t.dl['orchard-lane-copy.json']).buildings.length===2,'Download saves a project file of a project that is not open');
act('Orchard Lane','dl');ok(JSON.parse(t.dl['orchard-lane.json']).buildings.length===2,'and of the one that is');
openCard('Orchard Lane copy');
ok(head()==='Orchard Lane copy'&&t.proj().buildings.length===2,'the copy opens with the same plan');
t.tab('layouts');ok(t.$$('#lyList .card').length===1,'and the same layouts');
house(0,-150);await sleep(800);
t.click(t.$('#projBtn'));openCard('Orchard Lane');
ok(t.proj().buildings.length===2,'changing the copy leaves the original alone');
t.click(t.$('#projBtn'));
let asked='';t.w.confirm=m=>{asked=m;return false;};act('Orchard Lane copy','del');
ok(/Delete the project "Orchard Lane copy"\? This cannot be undone\./.test(asked)&&cards().length===3,'Delete asks first; saying no keeps the project');
t.w.confirm=()=>true;act('Orchard Lane copy','del');
ok(names()==='Orchard Lane | Untitled project 1'&&!Object.keys(stored()).some(k=>/^sitePlanSketcher\.p\./.test(k)&&!idx().items.some(e=>k.endsWith(e.id))),'saying yes removes it and its stored plan');

// ---- a reload: the start screen again, the same projects, the open one behind it
await sleep(800);
const t2=await boot({store:stored(),keepStart:true});
ok(!t2.$('#start').hidden&&names(t2)==='Orchard Lane | Untitled project 1'&&cards(t2)[0].on,'after a reload the start screen lists the same projects, the open one first');
ok(head(t2)==='Orchard Lane'&&t2.proj().buildings.length===2&&t2.$('#stClose').textContent==='Back to Orchard Lane','with that project on the map behind it, to carry on with');
openCard('Untitled project 1',t2);
ok(t2.$('#start').hidden&&head(t2)==='Untitled project 1'&&t2.proj().buildings.length===1,'or another one can be clicked instead');
ok(t2.errors.length===0,'no page errors after the reload ('+t2.errors.join('; ')+')');

// ---- deleting the open project
t.click(t.$('#stClose'));t.click(t.$('#projBtn'));act('Orchard Lane','del');
ok(names()==='Untitled project 1'&&t.proj().buildings.length===0&&head()==='New project, not named yet','deleting the project that is open leaves an empty plan');
t.tab('layouts');ok(t.$$('#lyList .card').length===0,'and takes its layouts with it');

// ---- a project file opens as a project of its own
const fi=t.$('#stFile');t.click(t.$('#projBtn'));openCard('Untitled project 1');
const saved=t.proj();t.click(t.$('#projBtn'));
Object.defineProperty(fi,'files',{value:[file('Elm Street.json',saved)],configurable:true});fi.dispatchEvent(new t.w.Event('change',{bubbles:true}));await sleep(80);
ok(t.$('#start').hidden&&head()==='Elm Street'&&t.proj().buildings.length===1&&/saved under Projects/.test(t.$('#toast').textContent),'Open a project file opens it as a new project named after the file');
t.click(t.$('#projBtn'));ok(names()==='Elm Street | Untitled project 1','and the project that was open is still in the list ('+names()+')');

// ---- the example site is not a project
t.click(t.$('#stDemo'));
ok(t.$('#start').hidden&&head()==='Example site'&&!t.$('#banner').hidden&&t.proj().buildings.length===4,'See the example site shows the example');
house(0,0);await sleep(800);
t.click(t.$('#projBtn'));ok(names()==='Elm Street | Untitled project 1'&&!cards().some(c=>c.on),'changes to the example are not saved as a project, and none is marked open');
t.click(t.$('#stClose'));

// ---- a browser that already had a plan and layouts, from before there were projects
const old=await boot();await old.freshSite(old.row(0,[0,1]));old.tab('build');old.click(old.$('.typebtn[data-type="sf"]'));old.placeAt(-250,-150);old.tool('select');
old.tab('layouts');old.set('#lyName','Earlier option');old.click(old.$('#lySave'));
const v1=old.w.localStorage.getItem('sitePlanSketcher.v1'),ly=old.w.localStorage.getItem('sitePlanSketcher.layouts.v1');
const m=await boot({storage:v1,layouts:ly,keepStart:true});
ok(names(m)==='Untitled project 1'&&cards(m)[0].on&&m.proj().buildings.length===1,'a plan this browser already held becomes the first project, open and intact');
m.click(m.$('#stClose'));m.tab('layouts');ok(m.$$('#lyList .card').length===1&&/Earlier option/.test(m.$('#lyList').textContent),'with the layouts that were saved beside it');
// layouts alone, with only the example on the map
const m2=await boot({layouts:ly,keepStart:true});
m2.click(m2.$('#stClose'));m2.tab('layouts');ok(m2.$$('#lyList .card').length===1,'layouts saved earlier still show when no project is open');
m2.click(m2.$('#projBtn'));m2.set('#stName','First');m2.click(m2.$('#stNew'));m2.tab('layouts');
ok(head(m2)==='First'&&m2.$$('#lyList .card').length===1,'and they go with the first new project');
const m3=await boot({layouts:ly,keepStart:true});m3.w.confirm=()=>true;
const f3=m3.$('#stFile');Object.defineProperty(f3,'files',{value:[file('Other.json',saved)],configurable:true});f3.dispatchEvent(new m3.w.Event('change',{bubbles:true}));await sleep(80);
m3.click(m3.$('#projBtn'));
ok(names(m3)==='Other | Layouts saved earlier','or, when a file is opened instead, they are kept as a project of their own ('+names(m3)+')');
openCard('Layouts saved earlier',m3);m3.tab('layouts');
ok(m3.$$('#lyList .card').length===1&&m3.proj().buildings.length===1,'which opens with those layouts and the last of the plans');

// ---- a project with nothing but a building in it (no parcels picked) is still the one resumed after a reload
const n=await boot({keepStart:true});n.set('#stName','Sketch');n.click(n.$('#stNew'));
n.tab('build');n.click(n.$('.typebtn[data-type="sf"]'));n.placeAt(0,0);n.tool('select');await sleep(800);
const n2=await boot({store:stored(n),keepStart:true});
ok(names(n2)==='Sketch'&&cards(n2)[0].on&&head(n2)==='Sketch'&&n2.proj().buildings.length===1&&n2.$('#banner').hidden,'a project with no parcels picked is resumed after a reload too, not swapped for the example');
// and a named project that is still empty
const e1=await boot({keepStart:true});e1.set('#stName','Empty one');e1.click(e1.$('#stNew'));await sleep(50);
const e2=await boot({store:stored(e1),keepStart:true});
ok(names(e2)==='Empty one'&&head(e2)==='Empty one'&&e2.proj().buildings.length===0&&e2.$('#banner').hidden,'so is a named project with nothing in it yet');
ok(n2.errors.length===0&&e2.errors.length===0,'no page errors on those reloads');

ok(t.errors.length===0&&m.errors.length===0&&m2.errors.length===0&&m3.errors.length===0,'no page errors ('+t.errors.concat(m.errors,m2.errors,m3.errors).join('; ')+')');
console.log('\n'+R.pass+' passed, '+R.fails.length+' failed');R.fails.forEach(f=>console.log(' - '+f));process.exit(R.fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
