import type { SavedPayment, SavedPayments } from './payments';

const TZ = 'Asia/Tokyo';
const fmtYmd = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const fmtDay = new Intl.DateTimeFormat('ja-JP', { timeZone: TZ, month: 'numeric', day: 'numeric', weekday: 'short' });
const fmtTime = new Intl.DateTimeFormat('ja-JP', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const fmtSync = new Intl.DateTimeFormat('ja-JP', {
	timeZone: TZ,
	month: 'numeric',
	day: 'numeric',
	hour: '2-digit',
	minute: '2-digit',
	hourCycle: 'h23',
});

const fmtMoney = (amount: number, currency = 'JPY') =>
	new Intl.NumberFormat('ja-JP', { style: 'currency', currency }).format(amount);

export function renderPaymentsHtml(saved: SavedPayments, now = new Date()): string {
	const days = [
		{ date: now, tag: '今日' },
		{ date: new Date(now.getTime() - 86_400_000), tag: '昨日' },
	].map(({ date, tag }) => {
		const ymd = fmtYmd.format(date);
		const items = saved.payments
			.filter((p) => fmtYmd.format(new Date(p.createdAt)) === ymd)
			.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
		const total = items.reduce((sum, p) => sum + p.amount, 0);
		return { label: `${fmtDay.format(date)} ${tag}`, items, total };
	});

	const count = days.reduce((sum, d) => sum + d.items.length, 0);
	const total = days.reduce((sum, d) => sum + d.total, 0);
	const synced = saved.savedAt ? fmtSync.format(new Date(saved.savedAt)) : '未同期';

	const sections =
		count === 0
			? '<p class="empty">直近2日間の決済はありません</p>'
			: days
					.map((d) => {
						const rows = d.items
							.map((p: SavedPayment) => `<tr><td>${fmtTime.format(new Date(p.createdAt))}</td><td>${fmtMoney(p.amount, p.currency)}</td></tr>`)
							.join('');
						const body = rows ? `<table><tbody>${rows}</tbody></table>` : '<p class="empty">決済なし</p>';
						return `<section><h2>${d.label}<span>${d.items.length}件 / ${fmtMoney(d.total)}</span></h2>${body}</section>`;
					})
					.join('');

	return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>決済一覧</title>
<style>
body{margin:0;padding:20px 16px;font-family:system-ui,-apple-system,sans-serif;background:#f5f5f4;color:#1c1917}
main{max-width:440px;margin:0 auto}
h1{font-size:1.4rem;margin:0}
.meta{margin:4px 0 16px;font-size:.9rem;color:#57534e}
.total{padding:14px 16px;border-radius:10px;background:#1c1917;color:#fff;font-variant-numeric:tabular-nums}
.total strong{display:block;font-size:1.6rem;margin-top:2px}
section{margin-top:16px;padding:14px 16px;border-radius:10px;background:#fff}
h2{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:0 0 8px;font-size:1rem}
h2 span{font-size:.9rem;font-weight:500;color:#57534e;font-variant-numeric:tabular-nums}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
td{padding:8px 0;border-top:1px solid #e7e5e4;font-size:1.05rem}
td:last-child{text-align:right;font-weight:600}
.empty{margin:8px 0 0;color:#78716c;font-size:.95rem}
</style>
</head>
<body>
<main>
<h1>決済一覧</h1>
<p class="meta">最終同期 ${synced}</p>
<div class="total">直近2日間<strong>${count}件 / ${fmtMoney(total)}</strong></div>
${sections}
</main>
</body>
</html>`;
}
