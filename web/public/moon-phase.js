(() => {
  "use strict";
  const widget=document.getElementById("moon-phase-widget");
  if(!widget)return;
  const SYNODIC_MONTH_DAYS=29.530588853;
  const REFERENCE_NEW_MOON_UTC=Date.UTC(2000,0,6,18,14,0);
  const phases=[
    {name:"Luna nueva",icon:"🌑",start:0},
    {name:"Creciente",icon:"🌒",start:1.845},
    {name:"Cuarto creciente",icon:"🌓",start:5.536},
    {name:"Gibosa creciente",icon:"🌔",start:9.228},
    {name:"Luna llena",icon:"🌕",start:12.919},
    {name:"Gibosa menguante",icon:"🌖",start:16.611},
    {name:"Cuarto menguante",icon:"🌗",start:20.302},
    {name:"Menguante",icon:"🌘",start:23.994}
  ];
  const byId=id=>document.getElementById(id);
  function render(){
    const elapsed=(Date.now()-REFERENCE_NEW_MOON_UTC)/86400000;
    const age=((elapsed%SYNODIC_MONTH_DAYS)+SYNODIC_MONTH_DAYS)%SYNODIC_MONTH_DAYS;
    const index=phases.reduce((found,phase,i)=>age>=phase.start?i:found,0);
    const phase=phases[index];
    const illumination=Math.round((1-Math.cos(2*Math.PI*age/SYNODIC_MONTH_DAYS))*50);
    const dateLabel=new Intl.DateTimeFormat("es-CO",{day:"numeric",month:"short"}).format(new Date());
    if(byId("moon-phase-icon"))byId("moon-phase-icon").textContent=phase.icon;
    if(byId("moon-phase-name"))byId("moon-phase-name").textContent=phase.name;
    if(byId("moon-phase-details"))byId("moon-phase-details").textContent=illumination+"% de iluminación aproximada";
    if(byId("moon-phase-age"))byId("moon-phase-age").textContent="Ciclo lunar · "+dateLabel+" · día "+age.toFixed(1)+" de 29,5";
    widget.setAttribute("aria-label",phase.name+", "+illumination+"% de iluminación aproximada");
  }
  render();
  window.setInterval(render,60*60*1000);
})();
