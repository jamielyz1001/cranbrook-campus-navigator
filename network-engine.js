(() => {
  'use strict';

  const EARTH = 6371000;
  const OVERPASS_ENDPOINTS = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter'
  ];

  function haversine(a,b){
    const toRad=x=>x*Math.PI/180;
    const dLat=toRad(b.lat-a.lat), dLng=toRad(b.lng-a.lng);
    const la1=toRad(a.lat), la2=toRad(b.lat);
    const h=Math.sin(dLat/2)**2+Math.cos(la1)*Math.cos(la2)*Math.sin(dLng/2)**2;
    return 2*EARTH*Math.asin(Math.sqrt(h));
  }

  function edgeFactor(tags={}){
    const h=tags.highway || '';
    let f = {
      footway:1.00, path:1.00, pedestrian:1.00, steps:1.12,
      service:1.08, living_street:1.08, track:1.10,
      cycleway:1.12, residential:1.24, unclassified:1.20
    }[h] || 1.18;

    // Named campus paths are preferred, but never made unrealistically short.
    const name=(tags.name||'').toLowerCase();
    if (/trail|path|pathway|tamarack way|valley way|faculty way|institute way|academy way/.test(name)) f *= .94;
    if (tags.surface === 'unpaved' || tags.surface === 'gravel') f *= 1.04;
    return f;
  }

  function makeQuery(bbox){
    const [s,w,n,e]=bbox;
    return `[out:json][timeout:22];
      (
        way["highway"~"^(footway|path|pedestrian|steps|service|living_street|track|cycleway|residential|unclassified)$"](${s},${w},${n},${e});
      );
      out body geom;`;
  }

  async function fetchOverpass(bbox){
    const query=makeQuery(bbox);
    let lastError;
    for(const endpoint of OVERPASS_ENDPOINTS){
      try{
        const url=endpoint+'?data='+encodeURIComponent(query);
        const r=await fetch(url,{headers:{'Accept':'application/json'}});
        if(!r.ok) throw new Error(`Overpass ${r.status}`);
        const data=await r.json();
        if(!data.elements?.length) throw new Error('No network ways returned');
        return {data, endpoint};
      }catch(err){ lastError=err; }
    }
    throw lastError || new Error('Campus network service unavailable');
  }

  function buildGraph(elements){
    const nodes=new Map(), adj=new Map(), ways=[];
    const addNode=(id,p)=>{
      if(!nodes.has(id)) nodes.set(id,{id,lat:p.lat,lng:p.lon});
      if(!adj.has(id)) adj.set(id,[]);
    };

    for(const way of elements){
      if(way.type!=='way' || !way.nodes?.length || !way.geometry?.length) continue;
      if(way.tags?.foot === 'no') continue;
      // Avoid motorways/drive-through roads if one slips into the query.
      if(way.tags?.motor_vehicle === 'designated' && !['service','living_street'].includes(way.tags?.highway)) continue;

      const len=Math.min(way.nodes.length,way.geometry.length);
      if(len<2) continue;
      ways.push(way);

      for(let i=0;i<len;i++) addNode(way.nodes[i],way.geometry[i]);

      const factor=edgeFactor(way.tags);
      for(let i=0;i<len-1;i++){
        const aId=way.nodes[i], bId=way.nodes[i+1];
        const a=nodes.get(aId), b=nodes.get(bId);
        const meters=haversine(a,b);
        const weight=meters*factor;
        adj.get(aId).push({to:bId,weight,meters,wayId:way.id,tags:way.tags||{}});
        adj.get(bId).push({to:aId,weight,meters,wayId:way.id,tags:way.tags||{}});
      }
    }
    return {nodes,adj,ways};
  }

  // Small binary heap for Dijkstra.
  class MinHeap{
    constructor(){this.a=[]}
    push(item){this.a.push(item);this._up(this.a.length-1)}
    pop(){
      if(!this.a.length)return null;
      const top=this.a[0], last=this.a.pop();
      if(this.a.length){this.a[0]=last;this._down(0)}
      return top;
    }
    _up(i){while(i){const p=(i-1)>>1;if(this.a[p].d<=this.a[i].d)break;[this.a[p],this.a[i]]=[this.a[i],this.a[p]];i=p}}
    _down(i){for(;;){let l=i*2+1,r=l+1,m=i;if(l<this.a.length&&this.a[l].d<this.a[m].d)m=l;if(r<this.a.length&&this.a[r].d<this.a[m].d)m=r;if(m===i)break;[this.a[m],this.a[i]]=[this.a[i],this.a[m]];i=m}}
  }

  function snap(graph,point,maxMeters=180){
    let best=null,bestD=Infinity;
    for(const node of graph.nodes.values()){
      const d=haversine(point,node);
      if(d<bestD){bestD=d;best=node}
    }
    return best && bestD<=maxMeters ? {node:best,distance:bestD} : null;
  }

  function dijkstra(graph,startId,endId){
    if(startId===endId) return {nodeIds:[startId],meters:0};
    const dist=new Map([[startId,0]]), prev=new Map(), heap=new MinHeap();
    heap.push({id:startId,d:0});
    while(heap.a.length){
      const cur=heap.pop();
      if(cur.d!==dist.get(cur.id)) continue;
      if(cur.id===endId) break;
      for(const e of graph.adj.get(cur.id)||[]){
        const nd=cur.d+e.weight;
        if(nd<(dist.get(e.to)??Infinity)){
          dist.set(e.to,nd);prev.set(e.to,{id:cur.id,meters:e.meters});
          heap.push({id:e.to,d:nd});
        }
      }
    }
    if(!dist.has(endId)) return null;
    const ids=[];let x=endId, meters=0;
    while(x!==undefined){
      ids.push(x);
      const p=prev.get(x); if(!p) break;
      meters+=p.meters;x=p.id;
    }
    ids.reverse();
    return {nodeIds:ids,meters};
  }

  function route(graph,a,b,maxSnap=180){
    const sa=snap(graph,a,maxSnap), sb=snap(graph,b,maxSnap);
    if(!sa||!sb) return null;
    const result=dijkstra(graph,sa.node.id,sb.node.id);
    if(!result) return null;
    return {
      path:result.nodeIds.map(id=>({lat:graph.nodes.get(id).lat,lng:graph.nodes.get(id).lng})),
      meters:result.meters,
      originSnapMeters:sa.distance,
      destinationSnapMeters:sb.distance,
      originNode:sa.node,
      destinationNode:sb.node
    };
  }

  window.CK_NETWORK = {
    fetchOverpass,
    buildGraph,
    route,
    haversine
  };
})();
