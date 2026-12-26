const PROMPT = `الصورة صفحة من كتاب لتعليم الصينية لطالب مصري. اشرح بعربي بسيط. رد بـ JSON فقط:
{"readable":true,"summary":"","sentences":[{"zh":"","py":"","ar":""}],"words":[{"zh":"","py":"","ar":"","pos":"","parts":"مكونات الحروف","ex":"","expy":"","exar":""}],"grammar":[{"pattern":"","ar":""}]}
البينيين بعلامات النغمات. حد أقصى 10 جمل و15 كلمة و4 قواعد. لو الصورة مش واضحة أو مفيهاش صيني خلي readable=false واكتب السبب في summary. متخمّنش.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { image, code } = req.body || {};
  if (!process.env.CLASS_CODE || code !== process.env.CLASS_CODE) return res.status(401).json({ error: 'كلمة السر غلط.' });
  if (typeof image !== 'string' || image.length > 4000000) return res.status(400).json({ error: 'الصورة مش مقبولة.' });
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: 'claude-sonnet-5-6', max_tokens: 8000, messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } },
        { type: 'text', text: PROMPT }] }] })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error?.message);
    const text = data.content.map(c => c.text || '').join('');
    res.json(JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)));
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: 'حصلت مشكلة في قراءة الصفحة. جرّب تاني.' });
  }
}
