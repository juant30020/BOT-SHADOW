'use strict';

const fs = require('fs');
const path = require('path');

function setEnvValue(file, name, value) {
  if (!/^[A-Z][A-Z0-9_]*$/.test(name || '') || typeof value !== 'string' || !value) {
    throw new Error('Nombre o valor inválido.');
  }
  if (!fs.existsSync(file)) {
    throw new Error('No existe .env. Copia primero .env.example a .env.');
  }

  const original = fs.readFileSync(file, 'utf8');
  const newline = original.includes('\r\n') ? '\r\n' : '\n';
  const endsWithNewline = original.endsWith('\n');
  const lines = original.split(/\r?\n/);
  if (endsWithNewline) lines.pop();
  const assignment = `${name}="${value.replace(/\\/g, '/')}"`;
  const matching = lines.findIndex(line => new RegExp(`^(?:export\\s+)?${name}\\s*=`).test(line.trim()));
  if (matching >= 0) lines[matching] = assignment;
  else {
    while (lines.length && lines.at(-1) === '') lines.pop();
    lines.push(assignment);
  }

  const temporary = `${file}.${process.pid}.tmp`;
  try {
    const updated = lines.join(newline) + (endsWithNewline ? newline : '');
    fs.writeFileSync(temporary, updated, { mode: 0o600 });
    fs.renameSync(temporary, file);
  } catch (error) {
    try { fs.unlinkSync(temporary); } catch {}
    throw new Error(`No se pudo actualizar ${name} en .env: ${error.message}`, { cause: error });
  }
}

if (require.main === module) {
  const [name, value] = process.argv.slice(2);
  try {
    setEnvValue(path.resolve(__dirname, '..', '.env'), name, value);
  } catch (error) {
    console.error(error.message === 'Nombre o valor inválido.'
      ? 'Uso interno: node scripts/set-env-value.js NOMBRE valor'
      : error.message);
    process.exitCode = 1;
  }
}

module.exports = { setEnvValue };
