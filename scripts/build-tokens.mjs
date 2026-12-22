// 공통 디자인 시스템(@bangmim/design-tokens)의 값을 CSS 변수로 바꾼다. tokens.css 는 직접 고치지 않는다.
import { readFile, writeFile } from 'node:fs/promises';
import { tokens } from '@bangmim/design-tokens';

const output = new URL('../tokens.css', import.meta.url);
const kebab = (value) => value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const groups = { colors: 'color', spacing: 'space', radii: 'radius', typography: 'font' };
const lines = Object.entries(groups).flatMap(([group, prefix]) => Object.entries(tokens[group])
  .map(([name, value]) => `  --ds-${prefix}-${kebab(name)}: ${typeof value === 'number' ? `${value}px` : value};`));
const css = `/* @bangmim/design-tokens 에서 생성. 고치려면 npm run tokens:build */\n:root {\n${lines.join('\n')}\n}\n`;

if (process.argv.includes('--check')) {
  const current = (await readFile(output, 'utf8')).replace(/\r\n/g, '\n');
  if (current !== css) throw new Error('tokens.css 가 디자인 시스템 값과 다릅니다. npm run tokens:build 를 실행하세요.');
  console.log('tokens.css 가 디자인 시스템 값과 같습니다.');
} else await writeFile(output, css);
