import assert from 'node:assert/strict';
import test from 'node:test';
import { findWriterMemo } from './writer-memo.mjs';

test('작성자가 남긴 메모를 찾는다', () => {
  assert.equal(findWriterMemo('지역별 제공 조건은 공식 문서를 추가로 확인해야 합니다.'), '추가로 확인');
  assert.equal(findWriterMemo('하락이 집중됐는지 확인할 필요가 있습니다.'), '확인할 필요가 있');
});

test('독자에게 하는 안내와 빈 값은 통과한다', () => {
  assert.equal(findWriterMemo('쓰기 전에 브라우저 버전을 확인해야 합니다.'), '');
  assert.equal(findWriterMemo(undefined), '');
});
