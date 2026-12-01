const test = require('node:test');

test('Load PGN R3 normalizes BOM, CRLF and movetext U+200B while preserving header/comment Unicode and same-file retry', { skip: 'R3 is not present in baseline d797a78' }, () => {});
test('headers-only PGN is rejected before persistence and preserves the active board', { skip: 'R3 is not present in baseline d797a78' }, () => {});
test('Load PGN R3 uses FileReader fallback, handles read error/abort, and rejects oversize before reading', { skip: 'R3 is not present in baseline d797a78' }, () => {});
test('Load PGN capacity keeps the prior board, exposes one recovery message, and resumes the pending import', { skip: 'R3 is not present in baseline d797a78' }, () => {});
