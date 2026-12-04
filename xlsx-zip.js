/* Utilidades ZIP/XLSX sin dependencias externas. Descomprime ZIP Deflate y vuelve a empaquetar en modo Store. */
(function (global) {
  'use strict';
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8');
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[n] = c >>> 0;
  }
  function crc32(bytes) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function findEocd(view) {
    const min = Math.max(0, view.byteLength - 65557);
    for (let i = view.byteLength - 22; i >= min; i--) {
      if (view.getUint32(i, true) === 0x06054B50) return i;
    }
    throw new Error('El archivo de plantilla no es un ZIP/XLSX válido.');
  }
  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador no admite descompresión ZIP. Actualiza Android System WebView o prueba desde la aplicación instalada.');
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function unzip(input) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const eocd = findEocd(view);
    const entryCount = view.getUint16(eocd + 10, true);
    let cursor = view.getUint32(eocd + 16, true);
    const files = Object.create(null);
    for (let i = 0; i < entryCount; i++) {
      if (view.getUint32(cursor, true) !== 0x02014B50) throw new Error('La plantilla Excel contiene un directorio ZIP dañado.');
      const flags = view.getUint16(cursor + 8, true);
      const method = view.getUint16(cursor + 10, true);
      const compressedSize = view.getUint32(cursor + 20, true);
      const fileNameLength = view.getUint16(cursor + 28, true);
      const extraLength = view.getUint16(cursor + 30, true);
      const commentLength = view.getUint16(cursor + 32, true);
      const localOffset = view.getUint32(cursor + 42, true);
      const nameBytes = bytes.subarray(cursor + 46, cursor + 46 + fileNameLength);
      const fileName = decoder.decode(nameBytes);
      cursor += 46 + fileNameLength + extraLength + commentLength;
      if (!fileName || fileName.endsWith('/')) continue;
      if (view.getUint32(localOffset, true) !== 0x04034B50) throw new Error(`No se pudo leer el archivo interno ${fileName}.`);
      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const compressed = bytes.subarray(dataStart, dataStart + compressedSize);
      if (method === 0) files[fileName] = compressed.slice();
      else if (method === 8) files[fileName] = await inflateRaw(compressed);
      else throw new Error(`La plantilla usa un método ZIP no compatible (${method}) en ${fileName}.`);
      // Los nombres del libro de Excel no necesitan decodificación especial; flags se leen para compatibilidad.
      void flags;
    }
    return files;
  }
  function zip(files) {
    const names = Object.keys(files).filter(name => !name.endsWith('/'));
    const localParts = [];
    const centralParts = [];
    let localOffset = 0;
    const dosDate = 33; // 1980-01-01
    const dosTime = 0;
    for (const name of names) {
      const nameBytes = encoder.encode(name);
      const data = files[name] instanceof Uint8Array ? files[name] : new Uint8Array(files[name]);
      const crc = crc32(data);
      const local = new Uint8Array(30 + nameBytes.length + data.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034B50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, nameBytes.some(b => b > 0x7F) ? 0x0800 : 0, true);
      lv.setUint16(8, 0, true); // Store, sin compresión
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      local.set(nameBytes, 30);
      local.set(data, 30 + nameBytes.length);
      localParts.push(local);

      const central = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014B50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, nameBytes.some(b => b > 0x7F) ? 0x0800 : 0, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, localOffset, true);
      central.set(nameBytes, 46);
      centralParts.push(central);
      localOffset += local.length;
    }
    const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054B50, true);
    ev.setUint16(4, 0, true); ev.setUint16(6, 0, true);
    ev.setUint16(8, names.length, true); ev.setUint16(10, names.length, true);
    ev.setUint32(12, centralSize, true); ev.setUint32(16, localOffset, true);
    ev.setUint16(20, 0, true);
    const total = localOffset + centralSize + eocd.length;
    const output = new Uint8Array(total);
    let offset = 0;
    for (const part of localParts) { output.set(part, offset); offset += part.length; }
    for (const part of centralParts) { output.set(part, offset); offset += part.length; }
    output.set(eocd, offset);
    return output;
  }
  global.MiFinanzasZip = { unzip, zip };
})(window);
