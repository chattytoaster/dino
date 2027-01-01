import http from 'node:http';
import { URL } from 'node:url';

const PORT = Number(process.env.MOCK_PORT || 4010);

const BASE_DINOS = [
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
    oid: 'txn:64207',
    nam: 'Tarbosaurus',
    att: 'Maleev 1955',
    tei: 'Maastrichtian',
    fea: 72.2,
    lla: 66.0,
    jdt: 'carnivore',
    img: 'php:11819',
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
    oid: 'txn:38563',
    nam: 'Deinonychus',
    att: 'Ostrom 1969',
    tei: 'Aptian',
    fea: 121.4,
    lla: 113.0,
    jdt: 'carnivore',
    img: 'php:11822',
    category: 'Dromaeosauridae',
  },
  {
    oid: 'txn:54822',
    nam: 'Utahraptor',
    att: 'Kirkland et al. 1993',
    tei: 'Barremian',
    fea: 129.4,
    lla: 125.0,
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
    oid: 'txn:38864',
    nam: 'Styracosaurus',
    att: 'Lambe 1913',
    tei: 'Campanian',
    fea: 83.6,
    lla: 72.2,
    jdt: 'herbivore',
    img: 'php:5731',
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
    oid: 'txn:52874',
    nam: 'Tuojiangosaurus',
    att: 'Dong et al. 1977',
    tei: 'Oxfordian',
    fea: 161.5,
    lla: 155.7,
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

const state = {
  delayMs: Math.max(0, Number(process.env.MOCK_DELAY_MS || 0) || 0),
  errorMode: process.env.MOCK_ERROR_MODE || 'none',
  removedIds: new Set(),
  renamed: new Map(),
};

function toPbdbRecord(dino) {
  return {
    oid: dino.oid,
    rnk: 5,
    nam: state.renamed.get(dino.oid) ?? dino.nam,
    att: dino.att,
    tei: dino.tei,
    fea: dino.fea,
    lla: dino.lla,
    jdt: dino.jdt,
    img: dino.img,
  };
}

function getActiveRecords() {
  return BASE_DINOS.filter((d) => !state.removedIds.has(d.oid)).map(toPbdbRecord);
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': '*',
  });
  res.end(JSON.stringify(payload));
}

function sendThumbSvg(res, id) {
  const colors = ['#284f73', '#2f7e55', '#7c3aed', '#b45309', '#be123c'];
  const hash = [...String(id)].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const color = colors[hash % colors.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
    <path fill="${color}" d="M40 10c6 0 12 4 12 10 0 4-3 7-7 8l-3 1c-2 4-1 9 2 13l-5 2-4-6-6 3v11h-5V42l-7-4-9 6-3-4 10-8c3-7 9-14 17-18 2-3 5-4 8-4zm4 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
  </svg>`;
  res.writeHead(200, {
    'Content-Type': 'image/svg+xml; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store',
  });
  res.end(svg);
}

const server = http.createServer(async (req, res) => {
  if (!req.url) {
    sendJson(res, 400, { error: 'Missing URL' });
    return;
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    });
    res.end();
    return;
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname === '/__mock/status') {
    sendJson(res, 200, {
      delayMs: state.delayMs,
      errorMode: state.errorMode,
      removedIds: Array.from(state.removedIds),
      renamed: Object.fromEntries(state.renamed),
    });
    return;
  }

  if (url.pathname === '/__mock/set') {
    if (url.searchParams.get('reset') === '1') {
      state.delayMs = 0;
      state.errorMode = 'none';
      state.removedIds.clear();
      state.renamed.clear();
    }
    if (url.searchParams.has('delayMs')) {
      state.delayMs = Math.max(0, Number(url.searchParams.get('delayMs')) || 0);
    }
    if (url.searchParams.has('errorMode')) {
      state.errorMode = url.searchParams.get('errorMode') || 'none';
    }
    if (url.searchParams.has('removeId')) {
      const id = url.searchParams.get('removeId');
      if (id) state.removedIds.add(id);
    }
    if (url.searchParams.has('restoreId')) {
      const id = url.searchParams.get('restoreId');
      if (id) state.removedIds.delete(id);
    }
    if (url.searchParams.has('renameId') && url.searchParams.has('newName')) {
      const id = url.searchParams.get('renameId');
      const newName = url.searchParams.get('newName');
      if (id && newName) state.renamed.set(id, newName);
    }
    sendJson(res, 200, {
      ok: true,
      delayMs: state.delayMs,
      errorMode: state.errorMode,
      removedIds: Array.from(state.removedIds),
      renamed: Object.fromEntries(state.renamed),
    });
    return;
  }

  if (url.pathname === '/data1.2/taxa/thumb.png') {
    sendThumbSvg(res, url.searchParams.get('id') || '0');
    return;
  }

  if (state.delayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, state.delayMs));
  }

  if (state.errorMode === '500') {
    sendJson(res, 500, { status_code: 500, errors: ['Simulated partner server error'] });
    return;
  }

  if (state.errorMode === 'invalid-json') {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(JSON.stringify({ unexpected: 'broken_shape', items: 42 }));
    return;
  }

  if (url.pathname === '/data1.2/taxa/list.json') {
    if (state.errorMode === 'empty') {
      sendJson(res, 200, { elapsed_time: 0.01, records: [] });
      return;
    }

    const baseName = url.searchParams.get('base_name');
    const matchNameRaw = url.searchParams.get('match_name');
    const limit = Math.max(1, Math.min(50, Number(url.searchParams.get('limit') || 12)));

    let filtered = BASE_DINOS.filter((d) => !state.removedIds.has(d.oid));

    if (baseName) {
      filtered = filtered.filter((d) => d.category.toLowerCase() === baseName.toLowerCase());
    } else if (matchNameRaw) {
      const needle = matchNameRaw.replace(/%/g, '').trim().toLowerCase();
      filtered = needle ? filtered.filter((d) => d.nam.toLowerCase().includes(needle)) : [];
    }

    const records = filtered.slice(0, limit).map(toPbdbRecord);

    sendJson(res, 200, { elapsed_time: 0.012, records });
    return;
  }

  if (url.pathname === '/data1.2/taxa/single.json') {
    const id = url.searchParams.get('id');
    const match = getActiveRecords().find((r) => r.oid === id);
    if (!match) {
      sendJson(res, 404, { status_code: 404, errors: [`Unknown taxon id '${id ?? ''}'`] });
      return;
    }
    sendJson(res, 200, { elapsed_time: 0.008, records: [match] });
    return;
  }

  sendJson(res, 404, { status_code: 404, errors: ['Endpoint not found'] });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[mock-partner-api] listening on http://127.0.0.1:${PORT}/data1.2`);
  console.log(
    `[mock-partner-api] delayMs=${state.delayMs}, errorMode=${state.errorMode}. Configure live via GET /__mock/set?delayMs=2000&errorMode=500`,
  );
});

function shutdown() {
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
