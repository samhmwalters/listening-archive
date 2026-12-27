import { unzipSync, strFromU8 } from 'fflate';
import { Builder, feed, wanted, ExportError } from './engine.js';

self.onmessage = async e => {
  try {
    const files = e.data.files, b = new Builder();
    let fed = 0, sawJson = false, zips = 0;
    const say = m => self.postMessage(m);
    for (const file of files) {
      if (/\.zip$/i.test(file.name) || file.type === 'application/zip' || file.type === 'application/x-zip-compressed') {
        zips++;
        let buf;
        try { buf = new Uint8Array(await file.arrayBuffer()); } catch { throw new ExportError('READ', 'This browser could not read that file. Try moving it out of a cloud folder first.'); }
        const names = [];
        try { unzipSync(buf, { filter: f => { names.push(f.name); return false; } }); } catch { throw new ExportError('NOT_ZIP', 'That zip will not open. It may have only half downloaded.'); }
        if (names.some(n => /\.json$/i.test(n))) sawJson = true;
        const list = names.filter(wanted).sort();
        for (let i = 0; i < list.length; i++) {
          say({ type: 'file', name: list[i].split('/').pop(), i, of: list.length, rows: b.rows.length + b.account.length });
          const out = unzipSync(buf, { filter: f => f.name === list[i] });
          if (feed(b, list[i], strFromU8(out[list[i]]))) fed++;
        }
      } else if (/\.json$/i.test(file.name)) {
        sawJson = true;
        if (wanted(file.name) && feed(b, file.name, await file.text())) fed++;
      }
    }
    if (!fed) {
      if (!zips && !sawJson) throw new ExportError('NOT_ZIP', 'That is not a Spotify export. It should be a .zip file, or the .json files from inside it.');
      throw new ExportError('NO_HISTORY', 'There is no listening history in that file. Spotify offers three separate downloads: tick “Extended streaming history” and use the file from that email.');
    }
    say({ type: 'sort', rows: b.rows.length + b.account.length });
    const A = b.build();
    self.postMessage({ type: 'done', archive: A }, [A.loc, A.ms, A.song, A.country, A.device, A.start, A.end, A.flags].map(x => x.buffer));
  } catch (err) {
    self.postMessage({ type: 'error', code: err.code || 'UNKNOWN', message: err.code ? err.message : 'Something went wrong while reading that file: ' + err.message });
  }
};
