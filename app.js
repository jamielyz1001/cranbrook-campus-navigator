(() => {
  'use strict';

  const DATA = window.CK_DATA;
  const CONFIG = window.CK_CONFIG || {};
  const NET = window.CK_NETWORK;
  const STORAGE_KEY = 'cranbrook_google_maps_key_v2';
  const CACHE_KEY = 'cranbrook_place_cache_v4';
  const $ = id => document.getElementById(id);

  let map, Route, Place, AdvancedMarkerElement, StreetViewService, LatLngBounds, Polyline;
  let markers=new Map(), resolved=new Map(), routeLines=[], networkLines=[];
  let graph=null, networkInfo=null, networkVisible=false;
  let currentPlaceId=null,currentCategory='All',currentSearch='',satellite=false,panorama;

  function setStatus(text,mode=''){
    $('statusText').textContent=text;
    $('statusPill').className='status-pill'+(mode?` ${mode}`:'');
  }
  function latLngLiteral(loc){
    if(!loc)return null;
    return {lat:typeof loc.lat==='function'?loc.lat():loc.lat,lng:typeof loc.lng==='function'?loc.lng():loc.lng};
  }

  function setupPanels(){
    document.querySelectorAll('.mode-tab').forEach(btn=>{
      btn.addEventListener('click',()=>{
        document.querySelectorAll('.mode-tab').forEach(b=>b.classList.toggle('active',b===btn));
        document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
        $(`panel-${btn.dataset.panel}`).classList.add('active');
      });
    });
  }
  function switchPanel(name){document.querySelector(`.mode-tab[data-panel="${name}"]`)?.click()}

  function setupDialog(){
    const dialog=$('setupDialog');
    const open=()=>{
      $('apiKeyInput').value=localStorage.getItem(STORAGE_KEY)||CONFIG.googleMapsApiKey||'';
      dialog.showModal();
    };
    $('setupBtn').addEventListener('click',open);
    $('openSetupBtn').addEventListener('click',open);
    $('dialogCloseBtn').addEventListener('click',()=>dialog.close());
    $('forgetKeyBtn').addEventListener('click',()=>{localStorage.removeItem(STORAGE_KEY);$('apiKeyInput').value=''});
    $('setupForm').addEventListener('submit',e=>{
      const value=$('apiKeyInput').value.trim();
      if(!value){e.preventDefault();$('apiKeyInput').focus();return}
      localStorage.setItem(STORAGE_KEY,value);
      setTimeout(()=>location.reload(),80);
    });
  }

  function initStaticUI(){
    setupPanels();setupDialog();buildCategoryChips();buildPlaceList();buildSelects();buildTours();
    $('placeSearch').addEventListener('input',e=>{currentSearch=e.target.value.toLowerCase().trim();buildPlaceList()});
    $('swapBtn').addEventListener('click',()=>{const o=$('originSelect').value;$('originSelect').value=$('destinationSelect').value;$('destinationSelect').value=o;computeSelectedRoute()});
    $('routeBtn').addEventListener('click',computeSelectedRoute);
    $('fitCampusBtn').addEventListener('click',fitCampus);
    $('clearRouteBtn').addEventListener('click',clearRoute);
    $('mapTypeBtn').addEventListener('click',()=>{
      if(!map)return;satellite=!satellite;map.setMapTypeId(satellite?'hybrid':'roadmap');
      $('mapTypeBtn').textContent=satellite?'Map':'Satellite';
    });
    $('networkBtn').addEventListener('click',toggleNetwork);
    $('sheetClose').addEventListener('click',()=> $('placeSheet').classList.remove('open'));
    $('toHereBtn').addEventListener('click',()=>{
      if(!currentPlaceId)return;$('destinationSelect').value=currentPlaceId;switchPanel('route');computeSelectedRoute();
    });
    $('streetViewBtn').addEventListener('click',openStreetView);
  }

  function buildCategoryChips(){
    const categories=['All',...new Set(DATA.places.map(p=>p.category))];
    $('categoryChips').innerHTML='';
    categories.forEach(cat=>{
      const b=document.createElement('button');b.className='chip'+(cat===currentCategory?' active':'');b.textContent=cat;
      b.addEventListener('click',()=>{currentCategory=cat;buildCategoryChips();buildPlaceList()});
      $('categoryChips').appendChild(b);
    });
  }
  function buildPlaceList(){
    const list=$('placeList');list.innerHTML='';
    DATA.places.filter(p=>(currentCategory==='All'||p.category===currentCategory)&&(!currentSearch||`${p.name} ${p.category} ${p.description}`.toLowerCase().includes(currentSearch)))
    .forEach(p=>{
      const card=document.createElement('div');card.className='place-card';
      card.innerHTML=`<div class="top"><strong>${p.name}</strong><span class="arrow">↗</span></div><small>${p.category}</small>`;
      card.addEventListener('click',()=>focusPlace(p.id));list.appendChild(card);
    });
  }
  function buildSelects(){
    const options=DATA.places.map(p=>`<option value="${p.id}">${p.name}</option>`).join('');
    $('originSelect').innerHTML=options;$('destinationSelect').innerHTML=options;
    $('originSelect').value='main_gate';$('destinationSelect').value='upper_school';
  }
  function buildTours(){
    $('tourList').innerHTML='';
    DATA.tours.forEach(t=>{
      const el=document.createElement('div');el.className='tour-card';
      el.innerHTML=`<h3>${t.name}</h3><p>${t.description}</p><div class="tour-stops">${t.label}</div><button class="primary-btn">Start this tour <span>→</span></button>`;
      el.querySelector('button').addEventListener('click',()=>computeTour(t));$('tourList').appendChild(el);
    });
  }

  function getApiKey(){return localStorage.getItem(STORAGE_KEY)||CONFIG.googleMapsApiKey||''}
  function loadGoogleMaps(){
    const key=getApiKey();
    if(!key){setStatus('Add a Google Maps key to begin');return}
    setStatus('Loading Google Maps…');
    window.__ckGoogleReady=()=>bootGoogle().catch(handleFatal);
    const s=document.createElement('script');s.async=true;s.defer=true;
    s.src=`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&callback=__ckGoogleReady`;
    s.onerror=()=>handleFatal(new Error('Google Maps script failed to load'));document.head.appendChild(s);
  }

  async function bootGoogle(){
    const [mapsLib,placesLib,routesLib,markerLib,streetLib,coreLib]=await Promise.all([
      google.maps.importLibrary('maps'),google.maps.importLibrary('places'),
      google.maps.importLibrary('routes'),google.maps.importLibrary('marker'),
      google.maps.importLibrary('streetView'),google.maps.importLibrary('core')
    ]);
    Place=placesLib.Place;Route=routesLib.Route;AdvancedMarkerElement=markerLib.AdvancedMarkerElement;
    StreetViewService=streetLib.StreetViewService;LatLngBounds=coreLib.LatLngBounds;Polyline=mapsLib.Polyline;

    map=new mapsLib.Map($('map'),{
      center:DATA.center,zoom:16,mapId:'DEMO_MAP_ID',mapTypeControl:false,streetViewControl:false,
      fullscreenControl:true,clickableIcons:true,gestureHandling:'greedy'
    });
    panorama=map.getStreetView();$('mapFallback').classList.add('hidden');

    setStatus('Resolving campus places…');
    await resolvePlaces();
    fitCampus();

    // Network loading is deliberately separate: the map still works if Overpass is temporarily unavailable.
    loadInternalNetwork();
    setStatus('Campus ready · loading path network', 'ready');
  }

  function loadCache(){try{return JSON.parse(localStorage.getItem(CACHE_KEY)||'{}')}catch{return{}}}
  function saveCache(c){try{localStorage.setItem(CACHE_KEY,JSON.stringify(c))}catch{}}

  async function resolvePlaces(){
    const cache=loadCache();
    for(const p of DATA.places){
      try{
        let place;const cached=cache[p.id];
        if(cached?.placeId){
          place=new Place({id:cached.placeId});
          await place.fetchFields({fields:['id','displayName','location','formattedAddress']});
        }else{
          const result=await Place.searchByText({
            textQuery:p.query,fields:['id','displayName','location','formattedAddress'],
            locationBias:DATA.center,maxResultCount:5,language:'en-US',region:'us'
          });
          if(!result.places?.length)throw new Error(`No place found: ${p.name}`);
          place=result.places.slice().sort((a,b)=>distanceToCenter(a.location)-distanceToCenter(b.location))[0];
          cache[p.id]={placeId:place.id};saveCache(cache);
        }
        resolved.set(p.id,{place,location:place.location,address:place.formattedAddress||''});
        addMarker(p,place.location);
      }catch(err){console.warn(err)}
    }
  }
  function distanceToCenter(loc){const p=latLngLiteral(loc);return Math.hypot(p.lat-DATA.center.lat,p.lng-DATA.center.lng)}
  function addMarker(p,position){
    const content=document.createElement('div');content.className='marker-pin';content.innerHTML=`<span>${p.short}</span>`;
    const marker=new AdvancedMarkerElement({map,position,title:p.name,content});
    marker.addListener('click',()=>focusPlace(p.id));markers.set(p.id,marker);
  }

  async function loadInternalNetwork(){
    $('engineMeta').textContent='Loading OpenStreetMap pedestrian geometry…';
    try{
      const fetched=await NET.fetchOverpass(DATA.networkBBox);
      graph=NET.buildGraph(fetched.data.elements);
      networkInfo={endpoint:fetched.endpoint};
      $('networkWays').textContent=graph.ways.length.toLocaleString();
      $('networkNodes').textContent=graph.nodes.size.toLocaleString();
      $('engineMeta').textContent='Ready · footways, paths and low-speed campus roads are connected as a graph.';
      $('engineDot').classList.add('ready');
      setStatus('Campus path network ready','ready');
    }catch(err){
      console.warn('Campus network load failed',err);
      $('engineMeta').textContent='Network service unavailable right now. Google Walking fallback is still available.';
      setStatus('Campus ready · Google fallback available','ready');
    }
  }

  function toggleNetwork(){
    if(!map)return;
    networkVisible=!networkVisible;
    $('networkBtn').textContent=networkVisible?'Hide network':'Path network';
    $('networkLegend').classList.toggle('open',networkVisible);
    if(!networkVisible){networkLines.forEach(x=>x.setMap(null));networkLines=[];return}
    if(!graph){$('engineMeta').textContent='Path network has not loaded yet.';networkVisible=false;$('networkBtn').textContent='Path network';$('networkLegend').classList.remove('open');return}
    graph.ways.forEach(w=>{
      const path=(w.geometry||[]).map(p=>({lat:p.lat,lng:p.lon}));
      if(path.length<2)return;
      const line=new Polyline({path,map,strokeColor:'#be7d42',strokeOpacity:.42,strokeWeight:2,zIndex:4,clickable:false});
      networkLines.push(line);
    });
  }

  function fitCampus(){
    if(!map||!LatLngBounds)return;
    const b=new LatLngBounds();resolved.forEach(x=>x.location&&b.extend(x.location));
    if(!b.isEmpty())map.fitBounds(b,65);else{map.setCenter(DATA.center);map.setZoom(16)}
  }
  function focusPlace(id){
    const p=DATA.places.find(x=>x.id===id);if(!p)return;currentPlaceId=id;
    $('sheetCategory').textContent=p.category;$('sheetName').textContent=p.name;$('sheetDescription').textContent=p.description;
    $('placeSheet').classList.add('open');const r=resolved.get(id);
    if(map&&r?.location){map.panTo(r.location);map.setZoom(18)}
  }

  function clearRoute(){
    routeLines.forEach(p=>p.setMap(null));routeLines=[];
    $('routeDistance').textContent='—';$('routeDuration').textContent='—';$('routeSource').hidden=true;
    $('routeNotice').textContent="The navigator prefers Cranbrook's mapped campus footpaths and service roads. Google Walking is used only if the campus graph cannot connect the two destinations.";
    $('routeNotice').classList.remove('warning');$('accessNote').hidden=true;
    $('snapNote').textContent='Routes start/end at the nearest mapped campus path rather than drawing a line to a building centroid.';
    if(panorama?.getVisible())panorama.setVisible(false);
  }

  function routeEndpoint(id){const r=resolved.get(id);return r?.place||DATA.places.find(p=>p.id===id)?.query||null}
  function endpointPoint(id){return latLngLiteral(resolved.get(id)?.location)}

  async function computeSelectedRoute(){
    if(!map){showRouteError('Connect Google Maps first.');return}
    const a=$('originSelect').value,b=$('destinationSelect').value;
    if(a===b){showRouteError('Choose two different locations.');return}
    clearRoute();setStatus('Calculating campus-safe path…');

    const pa=endpointPoint(a),pb=endpointPoint(b);
    if(graph&&pa&&pb){
      const local=NET.route(graph,pa,pb,190);
      if(local && local.path.length>1){
        drawCampusGraphRoute(local);
        showAccessNote(b);
        setStatus('Internal campus route ready','ready');
        return;
      }
    }
    await computeGoogleFallback(a,b);
  }

  function drawCampusGraphRoute(r){
    const line=new Polyline({
      path:r.path,map,strokeColor:'#153a31',strokeOpacity:.98,strokeWeight:6,zIndex:20,
      geodesic:true,clickable:false
    });
    routeLines=[line];
    const b=new LatLngBounds();r.path.forEach(p=>b.extend(p));map.fitBounds(b,70);
    $('routeDistance').textContent=formatDistance(r.meters);
    $('routeDuration').textContent=formatWalkingTime(r.meters);
    $('routeSource').hidden=false;$('routeSource').className='route-source';$('routeSource').textContent='Campus path network';
    $('routeNotice').textContent='Route follows connected campus footpath/road graph edges. No straight segment is drawn to a building center.';
    $('snapNote').textContent=`Nearest mapped path: start ${Math.round(r.originSnapMeters*3.28084)} ft · destination ${Math.round(r.destinationSnapMeters*3.28084)} ft. Small endpoint gaps are intentional to avoid drawing through buildings.`;
  }

  async function computeGoogleFallback(a,b){
    if(!Route){showRouteError('The internal network could not connect this pair and Google Routes is unavailable.');setStatus('Route unavailable','error');return}
    setStatus('Internal graph gap · trying Google Walking…');
    try{
      const {routes}=await Route.computeRoutes({
        origin:routeEndpoint(a),destination:routeEndpoint(b),travelMode:'WALKING',
        fields:['path','distanceMeters','durationMillis','viewport','warnings'],
        polylineQuality:'HIGH_QUALITY',languageCode:'en-US',units:'IMPERIAL'
      });
      if(!routes?.length)throw new Error('No walking route');
      const r=routes[0];
      const lines=r.createPolylines({polylineOptions:{strokeColor:'#153a31',strokeOpacity:.96,strokeWeight:6,zIndex:20}});
      lines.forEach(x=>{x.setMap(map);routeLines.push(x)});
      if(r.viewport)map.fitBounds(r.viewport,70);
      $('routeDistance').textContent=formatDistance(r.distanceMeters);$('routeDuration').textContent=formatDuration(r.durationMillis);
      $('routeSource').hidden=false;$('routeSource').className='route-source google';$('routeSource').textContent='Google Walking fallback';
      $('routeNotice').textContent='The internal campus graph did not have a connected route for this pair, so Google Walking was used. No straight-line fallback is ever drawn.';
      $('snapNote').textContent='If this Google route looks wrong, turn on “Path network” and inspect whether the missing campus path exists in OpenStreetMap.';
      showAccessNote(b);setStatus('Google walking route ready','ready');
    }catch(err){
      console.error(err);showRouteError('Neither the internal campus graph nor Google Walking returned a reliable route. Nothing is drawn rather than crossing buildings.');
      setStatus('Route unavailable','error');
    }
  }

  function showAccessNote(id){
    const p=DATA.places.find(x=>x.id===id);
    if(p?.access){$('accessNote').textContent=`Campus access note: ${p.access}`;$('accessNote').hidden=false}
  }
  function showRouteError(text){$('routeNotice').textContent=text;$('routeNotice').classList.add('warning')}

  async function computeTour(tour){
    if(!map){switchPanel('route');showRouteError('Connect Google Maps first.');return}
    clearRoute();switchPanel('route');setStatus(`Building ${tour.name}…`);
    let total=0,googleMs=0,usedGoogle=false,completed=0;const bounds=new LatLngBounds();

    for(let i=0;i<tour.stops.length-1;i++){
      const a=tour.stops[i],b=tour.stops[i+1],pa=endpointPoint(a),pb=endpointPoint(b);
      const local=graph&&pa&&pb?NET.route(graph,pa,pb,190):null;
      if(local&&local.path.length>1){
        const line=new Polyline({path:local.path,map,strokeColor:'#153a31',strokeOpacity:.92,strokeWeight:6,zIndex:20});
        routeLines.push(line);local.path.forEach(p=>bounds.extend(p));total+=local.meters;completed++;continue;
      }
      if(Route){
        try{
          const {routes}=await Route.computeRoutes({
            origin:routeEndpoint(a),destination:routeEndpoint(b),travelMode:'WALKING',
            fields:['path','distanceMeters','durationMillis','viewport'],polylineQuality:'HIGH_QUALITY'
          });
          if(routes?.length){
            const r=routes[0],lines=r.createPolylines({polylineOptions:{strokeColor:'#153a31',strokeOpacity:.86,strokeWeight:6,zIndex:20}});
            lines.forEach(x=>{x.setMap(map);routeLines.push(x)});
            total+=r.distanceMeters||0;googleMs+=r.durationMillis||0;usedGoogle=true;completed++;
            if(r.viewport){bounds.extend(r.viewport.getNorthEast());bounds.extend(r.viewport.getSouthWest())}
          }
        }catch{}
      }
    }
    if(!completed){showRouteError('The tour could not be connected reliably.');setStatus('Tour unavailable','error');return}
    if(!bounds.isEmpty())map.fitBounds(bounds,60);
    $('routeDistance').textContent=formatDistance(total);
    $('routeDuration').textContent=usedGoogle&&googleMs?formatWalkingTime(total):formatWalkingTime(total);
    $('routeSource').hidden=false;$('routeSource').className=usedGoogle?'route-source google':'route-source';
    $('routeSource').textContent=usedGoogle?'Campus graph + Google fallback':'Campus path network';
    $('routeNotice').textContent=`${tour.name}: ${tour.label}. ${usedGoogle?'At least one disconnected leg used Google Walking.':'All connected legs used the internal campus graph.'}`;
    setStatus(`${tour.name} ready`,'ready');
  }

  function formatDistance(m){
    if(!Number.isFinite(m))return'—';const miles=m/1609.344;
    return miles<.1?`${Math.round(m*3.28084)} ft`:`${miles.toFixed(miles<1?2:1)} mi`;
  }
  function formatDuration(ms){if(!Number.isFinite(ms))return'—';return`${Math.max(1,Math.round(ms/60000))} min`}
  function formatWalkingTime(m){if(!Number.isFinite(m))return'—';return`${Math.max(1,Math.round(m/80))} min`}

  async function openStreetView(){
    if(!currentPlaceId||!StreetViewService||!map)return;
    const loc=resolved.get(currentPlaceId)?.location;if(!loc)return;
    try{
      const service=new StreetViewService();
      const {data}=await service.getPanorama({location:loc,radius:140,preference:'nearest'});
      panorama.setPosition(data.location.latLng);panorama.setPov({heading:0,pitch:0});panorama.setVisible(true);$('placeSheet').classList.remove('open');
    }catch{$('sheetDescription').textContent='Google Street View does not appear to have a panorama close enough to this destination.'}
  }

  function handleFatal(err){
    console.error(err);setStatus('Google Maps setup error','error');$('mapFallback').classList.remove('hidden');
    $('routeNotice').textContent='Map failed to initialize. Check the API key, billing, website restriction, and enabled APIs.';$('routeNotice').classList.add('warning');
  }

  initStaticUI();loadGoogleMaps();
})();
