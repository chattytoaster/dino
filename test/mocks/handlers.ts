import { http, HttpResponse } from 'msw';

export const TEST_API_BASE = 'http://partner-api.test/data1.2';

export interface MockPbdbRecord {
  oid: string;
  nam: string;
  att?: string;
  tei?: string;
  fea?: number;
  lla?: number;
  jdt?: string;
  img?: string;
  category: string;
}

export const MOCK_DINOS: MockPbdbRecord[] = [
  {
    oid: 'txn:38613',
    nam: 'Tyrannosaurus',
    att: 'Osborn 1905',
    tei: 'Maastrichtian',
    fea: 72.2,
    lla: 66.0,
    jdt: 'carnivore',
    img: 'php:11819',
    category: 'Tyrannosauridae',
  },
  {
    oid: 'txn:38608',
    nam: 'Daspletosaurus',
    att: 'Russell 1970',
    tei: 'Campanian',
    fea: 83.6,
    lla: 72.2,
    jdt: 'carnivore',
    img: 'php:11818',
    category: 'Tyrannosauridae',
  },
  {
    oid: 'txn:38564',
    nam: 'Velociraptor',
    att: 'Osborn 1924',
    tei: 'Campanian',
    fea: 83.6,
    lla: 72.2,
    jdt: 'carnivore',
    img: 'php:11822',
    category: 'Dromaeosauridae',
  },
  {
    oid: 'txn:38866',
    nam: 'Triceratops',
    att: 'Marsh 1889',
    tei: 'Maastrichtian',
    fea: 72.2,
    lla: 66.0,
    jdt: 'herbivore',
    img: 'php:812',
    category: 'Ceratopsidae',
  },
  {
    oid: 'txn:38818',
    nam: 'Stegosaurus',
    att: 'Marsh 1877',
    tei: 'Kimmeridgian',
    fea: 155.7,
    lla: 145.0,
    jdt: 'herbivore',
    img: 'php:12185',
    category: 'Stegosauria',
  },
  {
    oid: 'txn:38834',
    nam: 'Ankylosaurus',
    att: 'Brown 1908',
    tei: 'Maastrichtian',
    fea: 72.2,
    lla: 66.0,
    jdt: 'herbivore',
    img: 'php:5006',
    category: 'Ankylosauria',
  },
  {
    oid: 'txn:38652',
    nam: 'Diplodocus',
    att: 'Marsh 1878',
    tei: 'Tithonian',
    fea: 155.7,
    lla: 145.0,
    jdt: 'herbivore',
    img: 'php:12187',
    category: 'Diplodocidae',
  },
];

function toPbdbRecord(item: MockPbdbRecord) {
  return {
    oid: item.oid,
    nam: item.nam,
    att: item.att,
    tei: item.tei,
    fea: item.fea,
    lla: item.lla,
    jdt: item.jdt,
    img: item.img,
  };
}

export const handlers = [
  http.get(`${TEST_API_BASE}/taxa/list.json`, ({ request }) => {
    const url = new URL(request.url);
    const baseName = url.searchParams.get('base_name');
    const matchName = url.searchParams.get('match_name');

    let filtered = MOCK_DINOS;
    if (baseName) {
      filtered = filtered.filter((d) => d.category.toLowerCase() === baseName.toLowerCase());
    } else if (matchName) {
      const needle = matchName.replace(/%/g, '').trim().toLowerCase();
      filtered = needle ? filtered.filter((d) => d.nam.toLowerCase().includes(needle)) : [];
    }

    return HttpResponse.json({
      elapsed_time: 0.01,
      records: filtered.map(toPbdbRecord),
    });
  }),

  http.get(`${TEST_API_BASE}/taxa/single.json`, ({ request }) => {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    const found = MOCK_DINOS.find((d) => d.oid === id);
    if (!found) {
      return HttpResponse.json(
        { status_code: 404, errors: [`Unknown taxon id '${id ?? ''}'`] },
        { status: 404 },
      );
    }
    return HttpResponse.json({
      elapsed_time: 0.005,
      records: [toPbdbRecord(found)],
    });
  }),
];
