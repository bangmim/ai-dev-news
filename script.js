document.querySelectorAll('.category summary').forEach((summary) => {
  summary.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      summary.parentElement.open = !summary.parentElement.open;
    }
  });
});

document.querySelectorAll('a.source-link').forEach((link) => {
  const host = new URL(link.href).hostname.replace(/^www\./, '');
  const label = host === 'developer.android.com' ? 'Android Developers 원문 보기' : host === 'openai.com' ? 'OpenAI 원문 보기' : host === 'docs.expo.dev' ? 'Expo 공식 문서 보기' : '원문 사이트로 이동';
  link.firstChild.textContent = label + ' ';
  link.setAttribute('aria-label', `${label} (새 탭)`);
});
