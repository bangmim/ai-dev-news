// 글에 남으면 안 되는 작성자 메모. 독자에게 하는 안내(「버전을 확인해야 합니다」)는 막지 않는다.
const memo = /추가로\s*확인|(?:확인|점검|검토)할\s*필요가\s*있/;

export const findWriterMemo = (text) => String(text ?? '').match(memo)?.[0] ?? '';
