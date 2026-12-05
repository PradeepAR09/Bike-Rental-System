const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: node scripts/parse_received_data.js [inputFile] [outputJson] [--csv]');
  process.exit(0);
}

const inputFile = args[0] || 'received_data.log';
const outputJson = args[1] || 'parsed_received_data.json';
const writeCsv = args.includes('--csv');

function parseLine(line) {
  // Example line:
  // [2026-05-19T13:54:23.265Z] POST /add-bike - Received Data: {"bike_name":"ns"}
  const re = /^\[(.+?)\]\s+([A-Z]+)\s+(\S+)\s+-\s+Received Data:\s+(.*)$/;
  const m = line.match(re);
  if (!m) return null;
  const [, timestamp, method, endpoint, dataStr] = m;
  let data = null;
  const trimmed = dataStr.trim();
  if (trimmed === '{}' || trimmed === '') {
    data = null;
  } else {
    try {
      data = JSON.parse(trimmed);
    } catch (e) {
      data = trimmed; // keep raw string if not valid JSON
    }
  }
  return { timestamp, method, endpoint, data, raw: dataStr };
}

try {
  const text = fs.readFileSync(path.resolve(inputFile), 'utf8');
  const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
  const parsed = [];
  for (const line of lines) {
    const p = parseLine(line);
    if (p) parsed.push(p);
  }

  fs.writeFileSync(path.resolve(outputJson), JSON.stringify(parsed, null, 2));
  console.log('Wrote', outputJson, 'with', parsed.length, 'entries');

  if (writeCsv) {
    const outCsv = path.join(path.dirname(outputJson), 'parsed_received_data.csv');
    const header = ['timestamp', 'method', 'endpoint', 'data_json'];
    const rows = [header.join(',')];
    for (const r of parsed) {
      const dataJson = r.data == null ? '' : JSON.stringify(r.data).replace(/"/g, '""');
      // Quote the field to keep commas safe
      rows.push(`"${r.timestamp}","${r.method}","${r.endpoint}","${dataJson}"`);
    }
    fs.writeFileSync(outCsv, rows.join('\n'));
    console.log('Wrote CSV', outCsv);
  }
} catch (err) {
  console.error('Error:', err.message);
  process.exit(1);
}
