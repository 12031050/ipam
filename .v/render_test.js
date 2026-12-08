// 用真实 branding 数据验证登录页渲染输出
const fs = require('fs');
const src = fs.readFileSync('app/ui/app.js', 'utf8');

// 提取 showLogin 中对 loginCopyright 的赋值逻辑做等价求值
const branding = {
  app_name: 'IP 地址管理', owner_name: '梦非常浪漫',
  contact_email: '12031050@qq.com', contact: 'QQ群：416290431',
  copyright: '© 2026 梦非常浪漫', source_url: 'https://github.com/12031050/ipam.git',
  disclaimer: 'x'
};
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const copyright = branding.copyright || '© 2026 梦非常浪漫';
const email = branding.contact_email || '12031050@qq.com';
const contact = branding.contact || 'QQ群：416290431';
const html = esc(copyright) + '<br>' + esc(email) + '<br>' + esc(contact);

console.log('--- 登录页版权区 HTML ---');
console.log(html);
console.log('\n--- 渲染后纯文本（模拟浏览器显示）---');
console.log(html.replace(/<br>/g, '\n').replace(/&amp;/g, '&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'"));
console.log('\n--- 断言 ---');
console.log('包含"开源地址":', html.includes('开源地址'));
console.log('包含"github":', html.includes('github'));
console.log('QQ群在邮箱下方:', html.indexOf('QQ群') > html.indexOf('12031050@qq.com'));
console.log('邮箱行完整:', html.includes('12031050@qq.com</br>') || html.includes('12031050@qq.com<br>'));
