// SHA-256 as a plain synchronous function: the middleware (edge) has no node:crypto and its Web
// Crypto is async, while the admin check is needed inline.
const primes: number[] = [];
for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n);
const frac = (x: number) => ((x - Math.floor(x)) * 2 ** 32) | 0;
const K = primes.map((p) => frac(Math.cbrt(p)));
const H = primes.slice(0, 8).map((p) => frac(Math.sqrt(p)));
const rot = (x: number, n: number) => (x >>> n) | (x << (32 - n));

export function sha256(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const size = (((bytes.length + 8) >> 6) + 1) * 64;
  const data = new DataView(new ArrayBuffer(size));
  bytes.forEach((b, i) => data.setUint8(i, b));
  data.setUint8(bytes.length, 0x80);
  data.setUint32(size - 4, bytes.length * 8);
  const h = [...H];
  for (let at = 0; at < size; at += 64) {
    const w: number[] = [];
    let [a, b, c, d, e, f, g, x] = h;
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = data.getInt32(at + i * 4);
      else {
        const p = w[i - 15], q = w[i - 2];
        w[i] = (w[i - 16] + (rot(p, 7) ^ rot(p, 18) ^ (p >>> 3)) + w[i - 7] + (rot(q, 17) ^ rot(q, 19) ^ (q >>> 10))) | 0;
      }
      const t1 = (x + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      [x, g, f, e, d, c, b, a] = [g, f, e, (d + t1) | 0, c, b, a, (t1 + t2) | 0];
    }
    [a, b, c, d, e, f, g, x].forEach((v, i) => { h[i] = (h[i] + v) | 0; });
  }
  return h.map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("");
}
