window.CK_DATA = {
  center: { lat: 42.5728, lng: -83.2514 },

  // Campus-core bbox used only for loading pedestrian geometry.
  // south, west, north, east
  networkBBox: [42.5648, -83.2630, 42.5815, -83.2400],

  places: [
    { id:'main_gate', name:'Main Entrance', category:'Entrance', short:'ME',
      query:'Cranbrook Schools 39221 Woodward Avenue Bloomfield Hills MI 48304',
      description:'Primary Woodward Avenue entrance to the Cranbrook Educational Community.',
      access:'Official directions use 39221 Woodward Avenue and continue onto Tamarack Way.' },

    { id:'upper_school', name:'Cranbrook Upper School', category:'School', short:'US',
      query:'Cranbrook Upper School Bloomfield Hills Michigan',
      description:'Upper School campus for grades 9–12.' },

    { id:'middle_boys', name:'Middle School for Boys', category:'School', short:'MB',
      query:'Cranbrook Kingswood Middle School for Boys 1060 Vaughan Road Bloomfield Hills Michigan',
      description:'Middle School for Boys on the Vaughan Campus.',
      access:'Official directions use Tamarack Way → Valley Way → the 4-way stop, or the Vaughan gate.' },

    { id:'middle_girls', name:'Middle School for Girls', category:'School', short:'MG',
      query:'Cranbrook Kingswood Middle School for Girls Tamarack Way Bloomfield Hills Michigan',
      description:'Middle School for Girls between the Kingswood area and the Institute of Science.',
      access:'Official venue directions describe crossing the wood bridge and following the paved path from Kingswood parking.' },

    { id:'brookside', name:'Brookside Lower School', category:'School', short:'BL',
      query:'Brookside School Cranbrook 550 Cranbrook Road Bloomfield Hills Michigan',
      description:'Lower School area for grades 1–5.' },

    { id:'science', name:'Institute of Science', category:'Arts & Science', short:'IS',
      query:'Cranbrook Institute of Science 1 Institute Way Bloomfield Hills Michigan',
      description:'Natural history and science museum at 1 Institute Way.' },

    { id:'art_museum', name:'Cranbrook Art Museum', category:'Arts & Science', short:'AM',
      query:'Cranbrook Art Museum Bloomfield Hills Michigan',
      description:'Contemporary art museum on the Academy campus.' },

    { id:'academy', name:'Academy of Art', category:'Arts & Science', short:'AA',
      query:'Cranbrook Academy of Art Bloomfield Hills Michigan',
      description:'Graduate art, architecture, and design community.' },

    { id:'house_gardens', name:'Cranbrook House & Gardens', category:'Gardens', short:'HG',
      query:'Cranbrook House and Gardens 380 Lone Pine Road Bloomfield Hills Michigan',
      description:'Historic house and formal gardens.' },

    { id:'japanese_garden', name:'Japanese Garden', category:'Gardens', short:'JG',
      query:'Cranbrook Japanese Garden 700 Cranbrook Road Bloomfield Hills Michigan',
      description:'Historic Japanese-style garden within the Cranbrook landscape.' },

    { id:'performing_arts', name:'Performing Arts Center', category:'Arts & Science', short:'PA',
      query:'Bailey Center for the Performing Arts Cranbrook Bloomfield Hills Michigan',
      description:'Performing arts facilities near the 550 Lone Pine parking area.' },

    { id:'wallace', name:'Wallace Ice Arena', category:'Athletics', short:'IA',
      query:'Wallace Ice Arena Cranbrook Bloomfield Hills Michigan',
      description:'Ice arena connected to the Lone Pine athletic area.',
      access:'Official directions identify a walking path beginning behind Wallace Ice Arena toward the Lower Fields.' },

    { id:'natatorium', name:'Williams Natatorium', category:'Athletics', short:'WN',
      query:'Williams Natatorium Cranbrook Bloomfield Hills Michigan',
      description:'Swimming and diving facility near the Performing Arts Center.' },

    { id:'lower_fields', name:'Lower Playing Fields', category:'Athletics', short:'LF',
      query:'Cranbrook Lower Fields Bloomfield Hills Michigan',
      description:'Athletic fields on the west side of the central campus.',
      access:'Official directions use Valley Way; the published walking route from 550 Lone Pine begins behind Wallace Ice Arena and crosses a bridge.' },

    { id:'baseball', name:'Jack Sanders Baseball Diamond', category:'Athletics', short:'BD',
      query:'Jack Sanders Baseball Diamond Cranbrook Bloomfield Hills Michigan',
      description:'Baseball diamond beside the Lower Fields.',
      access:'Official directions use the Lower Fields approach from Valley Way or the path from behind Wallace Ice Arena.' }
  ],

  tours: [
    { id:'admissions', name:'Admissions Walk',
      description:'Academic destinations using the internal pedestrian graph first.',
      stops:['main_gate','middle_girls','science','upper_school'],
      label:'Main Gate → Girls Middle → Science → Upper School' },

    { id:'arts', name:'Arts & Architecture',
      description:'Museums, Academy and historic landscape using mapped campus paths.',
      stops:['science','art_museum','academy','house_gardens','japanese_garden'],
      label:'Science → Art Museum → Academy → House → Japanese Garden' },

    { id:'athletics', name:'Athletics Circuit',
      description:'Lone Pine athletic facilities to Lower Fields using mapped paths whenever connected.',
      stops:['performing_arts','natatorium','wallace','lower_fields','baseball'],
      label:'PAC → Natatorium → Ice Arena → Lower Fields → Baseball' }
  ]
};
