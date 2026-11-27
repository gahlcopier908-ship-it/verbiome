/* Explicit, local learning-profile export. Backup/import stays in workspace-v1.js. */
(() => {
  const $ = id => document.getElementById(id);
  const keys = ['arshu_items', 'arshu_articles', 'arshu_notes', 'arshu_attempts', 'arshu_article_attempts','verbiome_review_attempts_v1'];
  const list = (data, key) => Array.isArray(data[key]) ? data[key] : [];
  const options = {
    items: 'profile-items', articles: 'profile-articles', notes: 'profile-notes',
    attempts: 'profile-attempts', ai: 'profile-ai'
  };
  const chosen = key => $(options[key]).checked;
  const omit = (record, names) => Object.fromEntries(Object.entries(record || {}).filter(([key]) => !names.includes(key)));
  async function counts() {
    const data = await chrome.storage.local.get(keys);
    $('export-counts').textContent = `本机现有：${list(data, 'arshu_items').length} 条词句 · ${list(data, 'arshu_articles').length} 篇文章 · ${list(data, 'arshu_notes').length} 条笔记 · ${list(data, 'arshu_attempts').length + list(data, 'arshu_article_attempts').length} 次练习`;
  }
  $('export-profile').onclick = async () => {
    const status = $('export-profile-status');
    try {
      if (!['items', 'articles', 'notes', 'attempts'].some(chosen)) {
        status.textContent = '请至少选择一类学习记录。'; return;
      }
      const data = await chrome.storage.local.get(keys);
      const content = {};
      if (chosen('items')) content.saved_items = list(data, 'arshu_items').map(item => chosen('ai') ? item : omit(item, ['aiAnalysis']));
      if (chosen('articles')) content.articles = list(data, 'arshu_articles').map(article => chosen('ai') ? article : omit(article, ['articleMap', 'articleMapDraft']));
      if (chosen('notes')) content.notes = list(data, 'arshu_notes');
      if (chosen('attempts')) {
        content.selection_attempts = list(data, 'arshu_attempts');
        content.article_attempts = list(data, 'arshu_article_attempts');
        content.review_attempts = list(data, 'verbiome_review_attempts_v1');
      }
      const payload = {
        schema: 'arshu.reader.learning.profile', version: 1,
        exported_at: new Date().toISOString(),
        purpose: '供本人在其他学习工具中使用；不作为 Verbiome 恢复备份',
        included: {saved_items: chosen('items'), articles: chosen('articles'), notes: chosen('notes'), attempts: chosen('attempts'), saved_ai: chosen('ai')},
        content
      };
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'}));
      const link = document.createElement('a');
      link.href = url; link.download = `verbiome-learning-profile-${new Date().toISOString().slice(0, 10)}.json`;
      link.click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
      status.textContent = '学习档案已生成并下载到本机；没有自动发送给其他服务。';
    } catch (error) { status.textContent = '生成失败：' + error.message; }
  };
  document.querySelector('[data-view="data"]').addEventListener('click', () => void counts().catch(error => {
    $('export-counts').textContent = '无法读取数量：' + error.message;
  }));
  if (location.hash === '#data') document.querySelector('[data-view="data"]').click();
})();
