const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const mappings = [
  ['@capacitor/core', 'core'],
  ['@capacitor/filesystem', 'filesystem'],
  ['@capacitor/share', 'share'],
  ['@capacitor/local-notifications', 'local-notifications']
];
for (const [pkg, name] of mappings) {
  const source = path.join(root, 'node_modules', pkg, 'dist', 'esm');
  const target = path.join(root, 'www', 'vendor', 'capacitor', name);
  if (!fs.existsSync(source)) {
    console.warn(`[Mi Finanzas] No se encontró ${source}; ejecuta npm install.`);
    continue;
  }
  fs.rmSync(target, { recursive: true, force: true });
  fs.mkdirSync(target, { recursive: true });
  fs.cpSync(source, target, { recursive: true });
  console.log(`[Mi Finanzas] Recursos web copiados: ${pkg}`);
}

