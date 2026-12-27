// 🛠️ Scrapers próprios SD — só APIs públicas sem chave.
// Nada de baixar mídia de terceiros (TikTok/Spotify fora).
const UA = { 'User-Agent': 'Mozilla/5.0 (SD-RPG-Bot)' };
const pegarJson = async (url) => {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

export async function clima(cidade) {
  const geo = await pegarJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cidade)}&count=1&language=pt`);
  const lugar = geo.results?.[0];
  if (!lugar) return null;
  const dados = await pegarJson(`https://api.open-meteo.com/v1/forecast?latitude=${lugar.latitude}&longitude=${lugar.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=auto`);
  const a = dados.current;
  return `🌤️ *${lugar.name}/${lugar.admin1 || ''}*\n🌡️ ${a.temperature_2m}°C  •  💧 ${a.relative_humidity_2m}%  •  💨 ${a.wind_speed_10m} km/h`;
}

export async function cotacao() {
  const d = await pegarJson('https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,BTC-BRL');
  const f = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  return `💱 *Cotações*\n🇺🇸 Dólar: ${f(d.USDBRL.bid)}\n🇪🇺 Euro: ${f(d.EURBRL.bid)}\n₿ Bitcoin: ${f(d.BTCBRL.bid)}`;
}

export async function cep(numero) {
  const limpo = String(numero).replace(/\D/g, '');
  if (limpo.length !== 8) return null;
  const d = await pegarJson(`https://viacep.com.br/ws/${limpo}/json/`);
  if (d.erro) return null;
  return `📍 *CEP ${d.cep}*\n${d.logradouro || ''}\n${d.bairro || ''} — ${d.localidade}/${d.uf}`;
}

// Foto pública via Wikimedia Commons (licença livre)
export async function foto(termo) {
  const d = await pegarJson(`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(termo)}&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url&iiurlwidth=900&format=json`);
  const paginas = Object.values(d.query?.pages || {});
  const img = paginas.find((p) => p.imageinfo?.[0]?.thumburl);
  return img ? img.imageinfo[0].thumburl : null;
}
