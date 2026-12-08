const fs=require('fs');
const src=fs.readFileSync('app/ui/app.js','utf8');
// 提取 renderAbout 的 rows 定义并求值
const m=src.match(/const rows = \[([\s\S]*?)\];/);
console.log('--- 关于页字段定义 ---');
console.log(m[1].trim());
console.log('\n--- 断言 ---');
console.log('rows 含"开源地址":', m[1].includes('开源地址'));
console.log('rows 含"QQ群":', m[1].includes('QQ群'));
console.log('rows 含"联系邮箱":', m[1].includes('联系邮箱'));
